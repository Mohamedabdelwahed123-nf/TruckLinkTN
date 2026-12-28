import "server-only";
import type { Prisma } from "@prisma/client";
import { findCity } from "@/core/domain/geo";
import { startOfTunisDay } from "@/core/domain/time";
import { prisma } from "@/lib/prisma";

const MAX_RESULTS = 60;
const MS_PER_DAY = 86_400_000;

export type SearchSort = "date" | "price" | "rating";

export interface SearchFilters {
  readonly from?: string;
  readonly to?: string;
  readonly date?: Date;
  readonly weight?: number;
  readonly truckType?: string;
  readonly sort?: SearchSort;
}

const ORDER: Record<SearchSort, Prisma.TripOrderByWithRelationInput[]> = {
  date: [{ departureDate: "asc" }, { driverProposedPrice: "asc" }],
  price: [{ driverProposedPrice: "asc" }, { departureDate: "asc" }],
  rating: [{ driver: { rating: "desc" } }, { departureDate: "asc" }],
};

const publicTrip = {
  id: true,
  departureCity: true,
  arrivalCity: true,
  departureDate: true,
  arrivalDate: true,
  capacityAvailable: true,
  estimatedDistanceKm: true,
  driverProposedPrice: true,
  recommendedMaxPrice: true,
  truck: { select: { brand: true, model: true, year: true, truckType: true, payloadMax: true } },
  driver: { select: { rating: true, totalTrips: true, user: { select: { name: true } } } },
} satisfies Prisma.TripSelect;

export type TripResult = ReturnType<typeof toResult>;

function toResult(trip: Prisma.TripGetPayload<{ select: typeof publicTrip }>) {
  const { driver, driverProposedPrice, estimatedDistanceKm, ...rest } = trip;
  return {
    ...rest,
    price: driverProposedPrice,
    distanceKm: estimatedDistanceKm,
    driver: { name: driver.user.name ?? "Chauffeur", rating: driver.rating, totalTrips: driver.totalTrips },
  };
}

/** Trips a client can really book: open, not gone yet, driven by a verified driver. */
export async function searchTrips(filters: SearchFilters): Promise<TripResult[]> {
  const from = cityFilter(filters.from);
  const to = cityFilter(filters.to);

  const trips = await prisma.trip.findMany({
    where: {
      status: "AVAILABLE",
      driver: { isVerified: true },
      departureCity: from,
      arrivalCity: to,
      departureDate: filters.date ? { gte: filters.date, lt: new Date(filters.date.getTime() + MS_PER_DAY) } : { gte: startOfTunisDay() },
      capacityAvailable: { gte: filters.weight ?? 0 },
      truck: filters.truckType ? { truckType: filters.truckType } : undefined,
    },
    orderBy: ORDER[filters.sort ?? "date"],
    take: MAX_RESULTS,
    select: publicTrip,
  });
  return trips.map(toResult);
}

/** An unknown city must return nothing rather than silently dropping the filter. */
function cityFilter(name: string | undefined): string | undefined {
  const typed = name?.trim();
  if (!typed) return undefined;
  return findCity(typed)?.name ?? typed;
}

/** One bookable trip with the latest reviews of its driver. */
export async function getTrip(id: string) {
  const trip = await prisma.trip.findFirst({
    where: { id, status: "AVAILABLE", driver: { isVerified: true }, departureDate: { gte: startOfTunisDay() } },
    select: { ...publicTrip, driver: { select: { ...publicTrip.driver.select, userId: true } } },
  });
  if (!trip) return null;

  const reviews = await prisma.review.findMany({
    where: { targetId: trip.driver.userId },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: { id: true, rating: true, comment: true, createdAt: true },
  });
  return { ...toResult(trip), reviews };
}
