import type { BookingStatus, Trip, Truck, User } from "@prisma/client";
import { assertLocalDatabase } from "@/lib/database-url";
import { prisma } from "@/lib/prisma";
import type { Actor } from "@/server/actor";

export const DAY_MS = 86_400_000;

export const CARGO = {
  cargoType: "Palettes",
  weight: 4000,
  pickupAddress: "12 rue de Marseille, Tunis",
  dropoffAddress: "Zone industrielle Poudrière, Sfax",
};

export interface DriverFixture {
  readonly actor: Actor;
  readonly profileId: string;
  readonly truck: Truck;
}

let sequence = 0;
const next = () => ++sequence;

export async function resetDatabase(): Promise<void> {
  assertLocalDatabase(process.env.DATABASE_URL);
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.user.deleteMany();
}

const actorOf = (user: User): Actor => ({ id: user.id, role: user.role });

export async function makeClient(): Promise<Actor> {
  return actorOf(await prisma.user.create({ data: { name: "Client", email: `client${next()}@test.tn`, role: "CLIENT" } }));
}

export async function makeAdmin(): Promise<Actor> {
  return actorOf(await prisma.user.create({ data: { name: "Admin", email: `admin${next()}@test.tn`, role: "ADMIN" } }));
}

export async function makeDriver(options: { isVerified?: boolean } = {}): Promise<DriverFixture> {
  const user = await prisma.user.create({
    data: {
      name: "Chauffeur",
      email: `driver${next()}@test.tn`,
      role: "DRIVER",
      driverProfile: { create: { isVerified: options.isVerified ?? true } },
    },
    include: { driverProfile: true },
  });
  const profileId = user.driverProfile?.id ?? "";
  const truck = await prisma.truck.create({
    data: { driverId: profileId, vin: `VIN-TEST-${next()}`, brand: "Volvo", model: "FH", year: 2022, payloadMax: 20, truckType: "Bâché", isVerified: options.isVerified ?? true },
  });
  return { actor: actorOf(user), profileId, truck };
}

export async function makeTrip(driver: DriverFixture, data: Partial<Trip> = {}): Promise<Trip> {
  return prisma.trip.create({
    data: {
      driverId: driver.profileId,
      truckId: driver.truck.id,
      departureCity: "Tunis",
      arrivalCity: "Sfax",
      departureDate: new Date(Date.now() + 2 * DAY_MS),
      capacityAvailable: 10_000,
      driverProposedPrice: 500,
      recommendedMaxPrice: 600,
      ...data,
      currentLocation: undefined,
    },
  });
}

export async function makeBooking(trip: Trip, client: Actor, status: BookingStatus, price = 500) {
  return prisma.booking.create({
    data: { ...CARGO, tripId: trip.id, clientId: client.id, status, requestedPrice: price, agreedPrice: price },
  });
}
