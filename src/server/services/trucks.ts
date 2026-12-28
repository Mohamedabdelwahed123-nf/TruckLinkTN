import "server-only";
import type { z } from "zod";
import { AppError } from "@/core/domain/errors";
import { prisma } from "@/lib/prisma";
import { assertRole, type Actor } from "../actor";
import { isUniqueViolation } from "../prisma-errors";
import { truckSchema } from "../schemas";

/** Creates the truck, or updates it when `id` is given. */
export async function saveTruck(actor: Actor, raw: z.input<typeof truckSchema>): Promise<{ id: string }> {
  assertRole(actor, "DRIVER");
  const { id, ...data } = truckSchema.parse(raw);
  const driver = await prisma.driverProfile.upsert({ where: { userId: actor.id }, update: {}, create: { userId: actor.id } });

  try {
    if (!id) return await prisma.truck.create({ data: { ...data, driverId: driver.id }, select: { id: true } });

    const truck = await prisma.truck.findFirst({ where: { id, driverId: driver.id } });
    if (!truck) throw new AppError("NOT_FOUND", "Camion introuvable.");
    // The papers were checked for this truck: another number, type or payload needs a new check.
    const isSame = truck.vin === data.vin && truck.truckType === data.truckType && truck.payloadMax === data.payloadMax;
    await prisma.truck.update({ where: { id }, data: { ...data, isVerified: truck.isVerified && isSame } });
    return { id };
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("CONFLICT", "Un camion avec ce numéro de série existe déjà.");
    throw error;
  }
}
