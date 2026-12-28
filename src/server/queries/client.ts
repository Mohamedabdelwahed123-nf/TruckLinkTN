import "server-only";
import type { Prisma } from "@prisma/client";
import { isTrackable } from "@/core/domain/booking";
import { prisma } from "@/lib/prisma";
import type { Actor } from "../actor";

const bookingView = {
  id: true,
  status: true,
  cargoType: true,
  weight: true,
  pickupAddress: true,
  dropoffAddress: true,
  requestedPrice: true,
  agreedPrice: true,
  createdAt: true,
  trip: {
    select: {
      id: true,
      status: true,
      departureCity: true,
      arrivalCity: true,
      departureDate: true,
      arrivalDate: true,
      estimatedDistanceKm: true,
      driverProposedPrice: true,
      currentLocation: true,
      truck: { select: { brand: true, model: true, truckType: true } },
      driver: { select: { rating: true, totalTrips: true, user: { select: { name: true, phoneNumber: true } } } },
    },
  },
  negotiation: {
    select: {
      status: true,
      offers: {
        select: { id: true, amount: true, proposedBy: true, status: true, message: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      },
    },
  },
  payment: { select: { amount: true, paymentMethod: true, status: true, transactionId: true, createdAt: true } },
  review: { select: { rating: true, comment: true } },
} satisfies Prisma.BookingSelect;

export type ClientBooking = Prisma.BookingGetPayload<{ select: typeof bookingView }>;

const MAX_BOOKINGS = 100;

/** The driver's number is shared once the booking is paid, never before. */
function withoutEarlyPhone(booking: ClientBooking): ClientBooking {
  if (isTrackable(booking.status)) return booking;
  const { driver } = booking.trip;
  return { ...booking, trip: { ...booking.trip, driver: { ...driver, user: { ...driver.user, phoneNumber: null } } } };
}

export async function getClientBookings(actor: Actor): Promise<ClientBooking[]> {
  const bookings = await prisma.booking.findMany({
    where: { clientId: actor.id },
    orderBy: { createdAt: "desc" },
    take: MAX_BOOKINGS,
    select: bookingView,
  });
  return bookings.map(withoutEarlyPhone);
}

export async function getClientBooking(actor: Actor, id: string): Promise<ClientBooking | null> {
  const booking = await prisma.booking.findFirst({ where: { id, clientId: actor.id }, select: bookingView });
  return booking && withoutEarlyPhone(booking);
}

export async function getProfile(actor: Actor) {
  return prisma.user.findUniqueOrThrow({
    where: { id: actor.id },
    select: { name: true, email: true, phoneNumber: true, createdAt: true },
  });
}
