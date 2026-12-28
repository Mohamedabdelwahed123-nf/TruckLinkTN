import "server-only";
import type { Prisma } from "@prisma/client";
import { AppError } from "@/core/domain/errors";
import { startOfTunisDay } from "@/core/domain/time";

type Tx = Prisma.TransactionClient;

/** Every change of a booking's or trip's state takes this lock first, so two of them never interleave. */
export async function lockTrip(tx: Tx, tripId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Trip" WHERE id = ${tripId} FOR UPDATE`;
}

/** A price can be agreed or paid only while the trip can still leave. */
export async function assertTripOpen(tx: Tx, tripId: string): Promise<void> {
  const open = await tx.trip.count({
    where: { id: tripId, status: { in: ["AVAILABLE", "FULL"] }, departureDate: { gte: startOfTunisDay() }, driver: { isVerified: true } },
  });
  if (open === 0) throw new AppError("CONFLICT", "Ce trajet n'est plus disponible.");
}

/** Simulated like the payment itself: online money is returned, promised cash is dropped. */
export async function undoPayments(tx: Tx, bookings: Prisma.BookingWhereInput): Promise<void> {
  await tx.payment.updateMany({ where: { booking: bookings, status: "SUCCESS" }, data: { status: "REFUNDED" } });
  await tx.payment.updateMany({ where: { booking: bookings, status: "PENDING" }, data: { status: "FAILED" } });
}

/** Closes offers and unpaid bookings, for a trip that leaves or is cancelled. */
export async function closeUnpaidBookings(tx: Tx, tripId: string): Promise<void> {
  await tx.priceNegotiation.updateMany({ where: { booking: { tripId }, status: "PENDING" }, data: { status: "EXPIRED" } });
  await tx.booking.updateMany({ where: { tripId, status: "PENDING_NEGOTIATION" }, data: { status: "NEGOTIATION_FAILED" } });
  await tx.booking.updateMany({ where: { tripId, status: "CONFIRMED" }, data: { status: "CANCELLED" } });
}

/** Cancels a trip that has not left and refunds its clients. Returns false when it is too late. */
export async function cancelOpenTrip(tx: Tx, tripId: string): Promise<boolean> {
  await lockTrip(tx, tripId);
  const cancelled = await tx.trip.updateMany({
    where: { id: tripId, status: { in: ["AVAILABLE", "FULL"] } },
    data: { status: "CANCELLED" },
  });
  if (cancelled.count !== 1) return false;
  await undoPayments(tx, { tripId, status: "PAID" });
  await tx.booking.updateMany({ where: { tripId, status: "PAID" }, data: { status: "CANCELLED" } });
  await closeUnpaidBookings(tx, tripId);
  return true;
}

export async function cancelOpenTripsOf(tx: Tx, driverId: string): Promise<void> {
  const trips = await tx.trip.findMany({ where: { driverId, status: { in: ["AVAILABLE", "FULL"] } }, select: { id: true } });
  for (const { id } of trips) await cancelOpenTrip(tx, id);
}
