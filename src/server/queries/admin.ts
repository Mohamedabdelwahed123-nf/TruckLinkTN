import "server-only";
import { prisma } from "@/lib/prisma";
import { assertRole, type Actor } from "../actor";

const PAGE_SIZE = 100;
export const ACTIVITY_DAYS = 14;
const MS_PER_DAY = 86_400_000;

/** Every payment, for exact totals: the list on screen is limited. */
const getAllPaymentLines = () =>
  prisma.payment.findMany({
    select: { amount: true, adminCommission: true, paymentMethod: true, status: true, settlementStatus: true },
  });

export async function getPaymentLines(actor: Actor) {
  assertRole(actor, "ADMIN");
  return getAllPaymentLines();
}

export async function getAdminOverview(actor: Actor) {
  assertRole(actor, "ADMIN");
  const since = new Date(Date.now() - ACTIVITY_DAYS * MS_PER_DAY);
  const [clients, drivers, pendingDrivers, openTrips, movingTrips, bookings, recent, payments, unsettledPayments] = await Promise.all([
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.user.count({ where: { role: "DRIVER" } }),
    prisma.driverProfile.count({ where: { isVerified: false } }),
    prisma.trip.count({ where: { status: { in: ["AVAILABLE", "FULL"] } } }),
    prisma.trip.count({ where: { status: "IN_PROGRESS" } }),
    prisma.booking.count(),
    prisma.booking.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    getAllPaymentLines(),
    prisma.payment.count({ where: { status: "SUCCESS", settlementStatus: "PENDING", booking: { status: "DELIVERED" } } }),
  ]);
  return { unsettledPayments, clients, drivers, pendingDrivers, openTrips, movingTrips, bookings, bookingDates: recent.map((b) => b.createdAt), payments };
}

export async function getAdminDrivers(actor: Actor) {
  assertRole(actor, "ADMIN");
  return prisma.driverProfile.findMany({
    orderBy: [{ isVerified: "asc" }, { createdAt: "desc" }],
    take: PAGE_SIZE,
    select: {
      id: true,
      isVerified: true,
      rating: true,
      totalTrips: true,
      createdAt: true,
      user: { select: { name: true, email: true, phoneNumber: true } },
      documents: { select: { id: true, type: true, status: true, adminNotes: true, url: true } },
      trucks: { select: { id: true, brand: true, model: true, truckType: true, vin: true, payloadMax: true, isVerified: true } },
    },
  });
}

export async function getAdminUsers(actor: Actor, search?: string) {
  assertRole(actor, "ADMIN");
  const term = search?.trim();
  return prisma.user.findMany({
    where: term
      ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { email: { contains: term, mode: "insensitive" } }] }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE,
    select: { id: true, name: true, email: true, phoneNumber: true, role: true, createdAt: true, _count: { select: { bookings: true } } },
  });
}

export async function getAdminBookings(actor: Actor) {
  assertRole(actor, "ADMIN");
  return prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE,
    select: {
      id: true,
      status: true,
      cargoType: true,
      weight: true,
      agreedPrice: true,
      requestedPrice: true,
      createdAt: true,
      client: { select: { name: true } },
      trip: { select: { departureCity: true, arrivalCity: true, departureDate: true, driver: { select: { user: { select: { name: true } } } } } },
    },
  });
}

export async function getAdminPayments(actor: Actor) {
  assertRole(actor, "ADMIN");
  return prisma.payment.findMany({
    // What still has to be settled comes first, so the limit never hides it.
    orderBy: [{ settlementStatus: "asc" }, { createdAt: "desc" }],
    take: PAGE_SIZE,
    select: {
      id: true,
      amount: true,
      adminCommission: true,
      paymentMethod: true,
      status: true,
      settlementStatus: true,
      createdAt: true,
      booking: {
        select: {
          status: true,
          client: { select: { name: true } },
          trip: { select: { departureCity: true, arrivalCity: true, driver: { select: { user: { select: { name: true } } } } } },
        },
      },
    },
  });
}

export type AdminDriver = Awaited<ReturnType<typeof getAdminDrivers>>[number];
export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>[number];
export type AdminPayment = Awaited<ReturnType<typeof getAdminPayments>>[number];
