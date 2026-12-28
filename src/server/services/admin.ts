import "server-only";
import type { z } from "zod";
import { AppError } from "@/core/domain/errors";
import { prisma } from "@/lib/prisma";
import { assertRole, type Actor } from "../actor";
import {
  changeRoleSchema,
  approveDriverSchema,
  paymentIdSchema,
  rejectDriverSchema,
  truckIdSchema,
} from "../schemas";
import { DOCUMENT_TYPES } from "./documents";
import { cancelOpenTripsOf } from "./trip-changes";

/** `documentIds` are the documents the admin had on screen: anything sent since must be looked at first. */
export async function approveDriver(actor: Actor, raw: z.input<typeof approveDriverSchema>): Promise<void> {
  assertRole(actor, "ADMIN");
  const { driverId, documentIds } = approveDriverSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    const usable = await tx.document.findMany({
      where: { driverId, status: { in: ["PENDING", "VALID"] } },
      select: { id: true, type: true },
    });
    const missing = DOCUMENT_TYPES.filter((type) => !usable.some((doc) => doc.type === type));
    if (missing.length > 0) {
      throw new AppError("CONFLICT", `Dossier incomplet : ${missing.length} document(s) manquant(s) ou refusé(s).`);
    }
    if (usable.some(({ id }) => !documentIds.includes(id))) {
      throw new AppError("CONFLICT", "Un document a changé depuis l'ouverture de cette page. Actualisez-la et vérifiez-le.");
    }
    await tx.document.updateMany({ where: { id: { in: documentIds }, driverId, status: "PENDING" }, data: { status: "VALID", adminNotes: null } });
    await tx.truck.updateMany({ where: { driverId }, data: { isVerified: true } });
    await tx.driverProfile.update({ where: { id: driverId }, data: { isVerified: true } });
  });
}

/** Refuses a new file, or withdraws an approval. Trips that have not left are cancelled. */
export async function rejectDriver(actor: Actor, raw: z.input<typeof rejectDriverSchema>): Promise<void> {
  assertRole(actor, "ADMIN");
  const { driverId, note } = rejectDriverSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    await tx.document.updateMany({ where: { driverId, status: { in: ["PENDING", "VALID"] } }, data: { status: "INVALID", adminNotes: note } });
    await tx.driverProfile.updateMany({ where: { id: driverId }, data: { isVerified: false } });
    await cancelOpenTripsOf(tx, driverId);
  });
}

/** For a truck added or changed after the driver's file was approved. */
export async function verifyTruck(actor: Actor, raw: z.input<typeof truckIdSchema>): Promise<void> {
  assertRole(actor, "ADMIN");
  const { truckId } = truckIdSchema.parse(raw);
  const updated = await prisma.truck.updateMany({ where: { id: truckId }, data: { isVerified: true } });
  if (updated.count !== 1) throw new AppError("NOT_FOUND", "Camion introuvable.");
}

/** Cash: the driver has paid the commission. Online: the driver has received their share. */
export async function settlePayment(actor: Actor, raw: z.input<typeof paymentIdSchema>): Promise<void> {
  assertRole(actor, "ADMIN");
  const { paymentId } = paymentIdSchema.parse(raw);
  const settled = await prisma.payment.updateMany({
    where: { id: paymentId, status: "SUCCESS", settlementStatus: "PENDING", booking: { status: "DELIVERED" } },
    data: { settlementStatus: "SETTLED" },
  });
  if (settled.count !== 1) throw new AppError("CONFLICT", "Ce paiement est déjà réglé ou la marchandise n'est pas encore livrée.");
}

export async function changeUserRole(actor: Actor, raw: z.input<typeof changeRoleSchema>): Promise<void> {
  assertRole(actor, "ADMIN");
  const { userId, role } = changeRoleSchema.parse(raw);
  if (userId === actor.id) throw new AppError("FORBIDDEN", "Vous ne pouvez pas changer votre propre rôle.");

  await prisma.$transaction(async (tx) => {
    const profile = await tx.driverProfile.findUnique({ where: { userId } });
    if (profile && role !== "DRIVER") {
      const moving = await tx.trip.count({ where: { driverId: profile.id, status: "IN_PROGRESS" } });
      if (moving > 0) throw new AppError("CONFLICT", "Ce chauffeur est en route. Attendez la fin de son trajet.");
      await cancelOpenTripsOf(tx, profile.id);
      await tx.driverProfile.update({ where: { id: profile.id }, data: { isVerified: false } });
    }
    await tx.user.update({
      where: { id: userId },
      data: { role, driverProfile: role === "DRIVER" ? { upsert: { update: {}, create: {} } } : undefined },
    });
  });
}
