import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import { canCancel, canPay, canReview, holdsCapacity } from "@/core/domain/booking";
import { AppError } from "@/core/domain/errors";
import { splitPayment } from "@/core/domain/money";
import { lowestOffer, respondToOffer, type Party } from "@/core/domain/negotiation";
import { prisma } from "@/lib/prisma";
import { assertRole, type Actor } from "../actor";
import { isUniqueViolation } from "../prisma-errors";
import {
  answerOfferSchema,
  bookingIdSchema,
  createBookingSchema,
  payBookingSchema,
  reviewSchema,
} from "../schemas";
import { assertTripOpen, lockTrip, undoPayments } from "./trip-changes";

type Tx = Prisma.TransactionClient;

const notFound = () => new AppError("NOT_FOUND", "Réservation introuvable.");
const changedMeanwhile = () => new AppError("CONFLICT", "Cette réservation vient de changer. Actualisez la page.");

export async function createBooking(actor: Actor, raw: z.input<typeof createBookingSchema>): Promise<{ id: string }> {
  assertRole(actor, "CLIENT");
  const { offer, ...cargo } = createBookingSchema.parse(raw);

  return prisma.$transaction(async (tx) => {
    await lockTrip(tx, cargo.tripId);
    await assertTripOpen(tx, cargo.tripId);
    const trip = await tx.trip.findUniqueOrThrow({ where: { id: cargo.tripId } });
    if (cargo.weight > trip.capacityAvailable) throw overCapacity(trip.capacityAvailable);

    const duplicate = await tx.booking.count({
      where: { tripId: trip.id, clientId: actor.id, status: { in: ["PENDING_NEGOTIATION", "CONFIRMED"] } },
    });
    if (duplicate > 0) throw new AppError("CONFLICT", "Vous avez déjà une réservation en cours sur ce trajet.");

    const askedPrice = trip.driverProposedPrice;
    if (offer === undefined || offer >= askedPrice) {
      await reserveCapacity(tx, trip.id, cargo.weight);
      return tx.booking.create({
        data: { ...cargo, clientId: actor.id, status: "CONFIRMED", requestedPrice: askedPrice, agreedPrice: askedPrice },
        select: { id: true },
      });
    }

    if (offer < lowestOffer(askedPrice)) {
      throw new AppError("INVALID", `Offre trop basse : proposez au moins ${lowestOffer(askedPrice)} TND.`);
    }
    return tx.booking.create({
      data: {
        ...cargo,
        clientId: actor.id,
        status: "PENDING_NEGOTIATION",
        requestedPrice: offer,
        negotiation: { create: { offers: { create: { proposedBy: "CLIENT", amount: offer } } } },
      },
      select: { id: true },
    });
  });
}

export async function answerOffer(actor: Actor, raw: z.input<typeof answerOfferSchema>): Promise<void> {
  const { bookingId, action, amount, message } = answerOfferSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    await lockTripOf(tx, bookingId);
    const booking = await tx.booking.findFirst({
      where: { id: bookingId, ...ownedBy(actor) },
      include: { trip: true, negotiation: { include: { offers: { orderBy: { createdAt: "desc" }, take: 1 } } } },
    });
    const negotiation = booking?.negotiation;
    const lastOffer = negotiation?.offers[0];
    if (!booking || !negotiation || !lastOffer) throw notFound();

    const by: Party = actor.role === "DRIVER" ? "DRIVER" : "CLIENT";
    const outcome = respondToOffer(
      {
        status: negotiation.status,
        askedPrice: booking.trip.driverProposedPrice,
        lastOffer: {
          amount: lastOffer.amount,
          status: lastOffer.status,
          proposedBy: lastOffer.proposedBy === "DRIVER" ? "DRIVER" : "CLIENT",
        },
      },
      { by, action, amount },
    );

    const claimed = await tx.negotiationOffer.updateMany({
      where: { id: lastOffer.id, status: "PENDING" },
      data: { status: outcome.previousOfferStatus },
    });
    if (claimed.count !== 1) throw changedMeanwhile();

    if (outcome.bookingStatus !== "NEGOTIATION_FAILED") await assertTripOpen(tx, booking.tripId);
    if (outcome.bookingStatus === "CONFIRMED") await reserveCapacity(tx, booking.tripId, booking.weight);
    if (outcome.newOffer) {
      await tx.negotiationOffer.create({
        data: { negotiationId: negotiation.id, proposedBy: by, amount: outcome.newOffer.amount, message },
      });
    }
    await tx.priceNegotiation.update({
      where: { id: negotiation.id },
      data: { status: outcome.negotiationStatus, finalAgreedPrice: outcome.agreedPrice },
    });
    const moved = await tx.booking.updateMany({
      where: { id: booking.id, status: "PENDING_NEGOTIATION" },
      data: { status: outcome.bookingStatus, agreedPrice: outcome.agreedPrice },
    });
    if (moved.count !== 1) throw changedMeanwhile();
  });
}

/** Open to both sides until the truck leaves. A paid booking is refunded in full. */
export async function cancelBooking(actor: Actor, raw: z.input<typeof bookingIdSchema>): Promise<void> {
  const { bookingId } = bookingIdSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    await lockTripOf(tx, bookingId);
    const booking = await tx.booking.findFirst({ where: { id: bookingId, ...ownedBy(actor) } });
    if (!booking) throw notFound();
    if (!canCancel(booking.status)) throw new AppError("CONFLICT", "Cette réservation ne peut plus être annulée.");

    const cancelled = await tx.booking.updateMany({
      where: { id: booking.id, status: booking.status },
      data: { status: "CANCELLED" },
    });
    if (cancelled.count !== 1) throw changedMeanwhile();

    await tx.priceNegotiation.updateMany({ where: { bookingId: booking.id, status: "PENDING" }, data: { status: "EXPIRED" } });
    await undoPayments(tx, { id: booking.id });
    if (holdsCapacity(booking.status)) await releaseCapacity(tx, booking.tripId, booking.weight);
  });
}

/**
 * Online payments are simulated: no gateway is called and no card is asked for.
 * Cash changes hands at delivery, so it only counts as received once the trip is completed.
 */
export async function payBooking(actor: Actor, raw: z.input<typeof payBookingSchema>): Promise<void> {
  assertRole(actor, "CLIENT");
  const { bookingId, method } = payBookingSchema.parse(raw);

  await prisma.$transaction(async (tx) => {
    await lockTripOf(tx, bookingId);
    const booking = await tx.booking.findFirst({ where: { id: bookingId, clientId: actor.id } });
    if (!booking) throw notFound();
    if (!canPay(booking.status) || booking.agreedPrice === null) {
      throw new AppError("CONFLICT", "Cette réservation n'est pas à payer.");
    }

    await assertTripOpen(tx, booking.tripId);
    const claimed = await tx.booking.updateMany({
      where: { id: booking.id, status: "CONFIRMED" },
      data: { status: "PAID" },
    });
    if (claimed.count !== 1) throw changedMeanwhile();

    const { amount, commission } = splitPayment(booking.agreedPrice);
    await tx.payment.create({
      data: {
        bookingId: booking.id,
        amount,
        adminCommission: commission,
        paymentMethod: method,
        status: method === "ONLINE" ? "SUCCESS" : "PENDING",
        transactionId: method === "ONLINE" ? `SIM-${randomUUID()}` : null,
      },
    });
  });
}

export async function reviewBooking(actor: Actor, raw: z.input<typeof reviewSchema>): Promise<void> {
  assertRole(actor, "CLIENT");
  const { bookingId, rating, comment } = reviewSchema.parse(raw);

  try {
    await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, clientId: actor.id },
        include: { trip: { include: { driver: true } } },
      });
      if (!booking) throw notFound();
      if (!canReview(booking.status)) throw new AppError("CONFLICT", "Vous pourrez noter le chauffeur une fois la marchandise livrée.");

      const { driver } = booking.trip;
      await tx.review.create({ data: { bookingId, authorId: actor.id, targetId: driver.userId, rating, comment } });
      const { _avg } = await tx.review.aggregate({ where: { targetId: driver.userId }, _avg: { rating: true } });
      await tx.driverProfile.update({
        where: { id: driver.id },
        data: { rating: Math.round((_avg.rating ?? rating) * 10) / 10 },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("CONFLICT", "Vous avez déjà noté cette livraison.");
    throw error;
  }
}

async function lockTripOf(tx: Tx, bookingId: string): Promise<void> {
  const booking = await tx.booking.findUnique({ where: { id: bookingId }, select: { tripId: true } });
  if (!booking) throw notFound();
  await lockTrip(tx, booking.tripId);
}

/** Limits a query to the bookings the actor takes part in. */
function ownedBy(actor: Actor): Prisma.BookingWhereInput {
  if (actor.role === "CLIENT") return { clientId: actor.id };
  if (actor.role === "DRIVER") return { trip: { driver: { userId: actor.id } } };
  throw new AppError("FORBIDDEN", "Vous n'avez pas accès à cette action.");
}

const overCapacity = (free: number) =>
  new AppError("CONFLICT", `La capacité restante est de ${free.toLocaleString("fr-FR")} kg sur ce trajet.`);

/** Conditional update, so two simultaneous bookings can never overload a truck. */
async function reserveCapacity(tx: Tx, tripId: string, weight: number): Promise<void> {
  const reserved = await tx.trip.updateMany({
    where: { id: tripId, status: "AVAILABLE", capacityAvailable: { gte: weight } },
    data: { capacityAvailable: { decrement: weight } },
  });
  if (reserved.count !== 1) {
    const trip = await tx.trip.findUnique({ where: { id: tripId } });
    throw trip?.status === "AVAILABLE"
      ? overCapacity(trip.capacityAvailable)
      : new AppError("CONFLICT", "Ce trajet n'a plus de capacité disponible.");
  }
  await tx.trip.updateMany({ where: { id: tripId, capacityAvailable: { lte: 0 } }, data: { status: "FULL" } });
}

async function releaseCapacity(tx: Tx, tripId: string, weight: number): Promise<void> {
  await tx.trip.update({ where: { id: tripId }, data: { capacityAvailable: { increment: weight } } });
  await tx.trip.updateMany({ where: { id: tripId, status: "FULL" }, data: { status: "AVAILABLE" } });
}
