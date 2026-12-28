import "server-only";
import type { Prisma } from "@prisma/client";
import { isTrackable } from "@/core/domain/booking";
import { roundTnd } from "@/core/domain/money";
import { prisma } from "@/lib/prisma";
import type { Actor } from "../actor";

const MAX_ROWS = 100;

/** Profile, documents and trucks: what decides whether the driver can work. */
export async function getDriverFile(actor: Actor) {
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: actor.id },
    select: {
      isVerified: true,
      rating: true,
      totalTrips: true,
      documents: { select: { id: true, type: true, status: true, adminNotes: true, createdAt: true } },
      trucks: {
        select: { id: true, vin: true, brand: true, model: true, year: true, payloadMax: true, truckType: true, status: true, isVerified: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  return profile ?? { isVerified: false, rating: 0, totalTrips: 0, documents: [], trucks: [] };
}

export type DriverFile = Awaited<ReturnType<typeof getDriverFile>>;
export type DriverTruck = DriverFile["trucks"][number];

const tripView = {
  id: true,
  status: true,
  departureCity: true,
  arrivalCity: true,
  departureDate: true,
  capacityAvailable: true,
  driverProposedPrice: true,
  recommendedMaxPrice: true,
  estimatedDistanceKm: true,
  truck: { select: { brand: true, model: true, truckType: true } },
  bookings: {
    where: { status: { notIn: ["CANCELLED", "NEGOTIATION_FAILED"] } },
    select: {
      id: true,
      status: true,
      cargoType: true,
      weight: true,
      agreedPrice: true,
      pickupAddress: true,
      dropoffAddress: true,
      client: { select: { name: true, phoneNumber: true } },
      payment: { select: { paymentMethod: true } },
    },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.TripSelect;

export type DriverTrip = Prisma.TripGetPayload<{ select: typeof tripView }>;

export async function getDriverTrips(actor: Actor): Promise<DriverTrip[]> {
  const trips = await prisma.trip.findMany({
    where: { driver: { userId: actor.id } },
    orderBy: { departureDate: "desc" },
    take: MAX_ROWS,
    select: tripView,
  });
  // The client's number is shared once the booking is paid, never before.
  return trips.map((trip) => ({
    ...trip,
    bookings: trip.bookings.map((booking) =>
      isTrackable(booking.status) ? booking : { ...booking, client: { ...booking.client, phoneNumber: null } },
    ),
  }));
}

export async function getDriverNegotiations(actor: Actor) {
  return prisma.booking.findMany({
    where: { status: "PENDING_NEGOTIATION", trip: { driver: { userId: actor.id } } },
    orderBy: { updatedAt: "desc" },
    take: MAX_ROWS,
    select: {
      id: true,
      cargoType: true,
      weight: true,
      client: { select: { name: true } },
      trip: { select: { departureCity: true, arrivalCity: true, departureDate: true, driverProposedPrice: true } },
      negotiation: {
        select: {
          status: true,
          offers: {
            select: { id: true, amount: true, proposedBy: true, status: true, message: true, createdAt: true },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });
}

export type DriverNegotiation = Awaited<ReturnType<typeof getDriverNegotiations>>[number];

export async function getDriverPayments(actor: Actor) {
  const payments = await prisma.payment.findMany({
    where: { booking: { trip: { driver: { userId: actor.id } } } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amount: true,
      adminCommission: true,
      paymentMethod: true,
      status: true,
      settlementStatus: true,
      createdAt: true,
      booking: { select: { status: true, client: { select: { name: true } }, trip: { select: { departureCity: true, arrivalCity: true } } } },
    },
  });
  return payments.map((payment) => ({ ...payment, net: roundTnd(payment.amount - payment.adminCommission) }));
}

export type DriverPayment = Awaited<ReturnType<typeof getDriverPayments>>[number];
