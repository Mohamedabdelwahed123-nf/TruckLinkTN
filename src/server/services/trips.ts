import "server-only";
import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import { AppError } from "@/core/domain/errors";
import { estimateTrip, findCity } from "@/core/domain/geo";
import { PricingService } from "@/core/services/pricing.service";
import { prisma } from "@/lib/prisma";
import { assertRole, type Actor } from "../actor";
import { publishTripSchema, tripIdSchema } from "../schemas";
import { cancelOpenTrip, closeUnpaidBookings, lockTrip } from "./trip-changes";

const pricing = new PricingService();
const MS_PER_HOUR = 3_600_000;

const conflict = (message: string) => new AppError("CONFLICT", message);

export async function publishTrip(actor: Actor, raw: z.input<typeof publishTripSchema>): Promise<{ id: string }> {
  assertRole(actor, "DRIVER");
  const input = publishTripSchema.parse(raw);

  const driver = await prisma.driverProfile.findUnique({ where: { userId: actor.id } });
  if (!driver?.isVerified) {
    throw new AppError("FORBIDDEN", "Votre dossier doit être validé avant de publier un trajet.");
  }
  const truck = await prisma.truck.findFirst({ where: { id: input.truckId, driverId: driver.id } });
  if (!truck) throw new AppError("NOT_FOUND", "Camion introuvable.");
  if (!truck.isVerified) throw conflict("Ce camion doit être vérifié par notre équipe avant de prendre la route.");

  const payloadKg = (truck.payloadMax ?? 0) * 1000;
  if (input.capacityAvailable > payloadKg) {
    throw new AppError("INVALID", `La charge utile de ce camion est de ${payloadKg.toLocaleString("fr-FR")} kg.`);
  }

  const estimate = estimateTrip(input.departureCity, input.arrivalCity);
  return prisma.trip.create({
    data: {
      ...input,
      driverId: driver.id,
      estimatedDistanceKm: estimate?.distanceKm,
      arrivalDate: estimate && new Date(input.departureDate.getTime() + estimate.durationHours * MS_PER_HOUR),
      recommendedMaxPrice: pricing.calculateRecommendedMaxPrice({
        departureCity: input.departureCity,
        arrivalCity: input.arrivalCity,
        weight: input.capacityAvailable,
      }),
    },
    select: { id: true },
  });
}

/** The truck leaves: paid cargo is in transit and everything still open is closed. */
export async function startTrip(actor: Actor, raw: z.input<typeof tripIdSchema>): Promise<void> {
  const { tripId } = tripIdSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    const trip = await findOwnTrip(tx, actor, tripId);
    await lockTrip(tx, tripId);
    const [paid, busy] = [
      await tx.booking.count({ where: { tripId, status: "PAID" } }),
      await tx.trip.count({ where: { truckId: trip.truckId, status: "IN_PROGRESS", id: { not: tripId } } }),
    ];
    if (busy > 0) throw conflict("Ce camion est déjà en route sur un autre trajet.");
    if (paid === 0) throw conflict("Aucune réservation payée sur ce trajet : vous ne pouvez pas encore partir.");

    const started = await tx.trip.updateMany({
      where: { id: tripId, status: { in: ["AVAILABLE", "FULL"] } },
      data: { status: "IN_PROGRESS", currentLocation: { startedAt: new Date().toISOString() } },
    });
    if (started.count !== 1) throw conflict("Ce trajet a déjà démarré ou est terminé.");

    await tx.booking.updateMany({ where: { tripId, status: "PAID" }, data: { status: "IN_TRANSIT" } });
    await closeUnpaidBookings(tx, tripId);
    await tx.truck.update({ where: { id: trip.truckId }, data: { status: "ON_TRIP" } });
  });
}

export async function completeTrip(actor: Actor, raw: z.input<typeof tripIdSchema>): Promise<void> {
  const { tripId } = tripIdSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    const trip = await findOwnTrip(tx, actor, tripId);
    const completed = await tx.trip.updateMany({
      where: { id: tripId, status: "IN_PROGRESS" },
      data: { status: "COMPLETED", arrivalDate: new Date() },
    });
    if (completed.count !== 1) throw conflict("Ce trajet n'est pas en cours.");

    await tx.booking.updateMany({ where: { tripId, status: "IN_TRANSIT" }, data: { status: "DELIVERED" } });
    // Cash is handed over at delivery.
    await tx.payment.updateMany({
      where: { booking: { tripId, status: "DELIVERED" }, paymentMethod: "CASH", status: "PENDING" },
      data: { status: "SUCCESS" },
    });
    const arrival = findCity(trip.arrivalCity);
    await tx.truck.update({
      where: { id: trip.truckId },
      data: { status: "AVAILABLE", currentLatitude: arrival?.lat, currentLongitude: arrival?.lng },
    });
    await tx.driverProfile.update({ where: { id: trip.driverId }, data: { totalTrips: { increment: 1 } } });
  });
}

export async function cancelTrip(actor: Actor, raw: z.input<typeof tripIdSchema>): Promise<void> {
  const { tripId } = tripIdSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    await findOwnTrip(tx, actor, tripId);
    if (!(await cancelOpenTrip(tx, tripId))) throw conflict("Ce trajet ne peut plus être annulé.");
  });
}

async function findOwnTrip(tx: Prisma.TransactionClient, actor: Actor, tripId: string) {
  assertRole(actor, "DRIVER");
  const trip = await tx.trip.findFirst({ where: { id: tripId, driver: { userId: actor.id } } });
  if (!trip) throw new AppError("NOT_FOUND", "Trajet introuvable.");
  return trip;
}
