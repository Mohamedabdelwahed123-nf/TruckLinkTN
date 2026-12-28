import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import type { Actor } from "@/server/actor";
import { searchTrips } from "@/server/queries/search";
import { cancelTrip, completeTrip, publishTrip, startTrip } from "@/server/services/trips";
import { createBooking, payBooking } from "@/server/services/bookings";
import { CARGO, DAY_MS, makeBooking, makeClient, makeDriver, makeTrip, resetDatabase, type DriverFixture } from "./fixtures";

let client: Actor;
let driver: DriverFixture;

beforeEach(async () => {
  await resetDatabase();
  [client, driver] = await Promise.all([makeClient(), makeDriver()]);
});

const tripInput = (truckId: string) => ({
  truckId,
  departureCity: "Tunis",
  arrivalCity: "Gabès",
  departureDate: new Date(Date.now() + 3 * DAY_MS),
  capacityAvailable: 12_000,
  driverProposedPrice: 700,
});

describe("publishTrip", () => {
  it("publishes with the distance and the recommended price filled in", async () => {
    const { id } = await publishTrip(driver.actor, tripInput(driver.truck.id));
    const trip = await prisma.trip.findUniqueOrThrow({ where: { id } });
    expect(trip).toMatchObject({ driverId: driver.profileId, status: "AVAILABLE", driverProposedPrice: 700 });
    expect(trip.estimatedDistanceKm).toBeGreaterThan(300);
    expect(trip.recommendedMaxPrice).toBeGreaterThan(300);
  });

  it("requires a verified driver", async () => {
    const newcomer = await makeDriver({ isVerified: false });
    await expect(publishTrip(newcomer.actor, tripInput(newcomer.truck.id))).rejects.toThrow("validé");
  });

  it("requires a truck checked by the team", async () => {
    await prisma.truck.update({ where: { id: driver.truck.id }, data: { isVerified: false } });
    await expect(publishTrip(driver.actor, tripInput(driver.truck.id))).rejects.toThrow("vérifié");
  });

  it("refuses another driver's truck", async () => {
    const other = await makeDriver();
    await expect(publishTrip(driver.actor, tripInput(other.truck.id))).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses more than the truck can carry, unknown cities and a round trip to the same city", async () => {
    const input = tripInput(driver.truck.id);
    await expect(publishTrip(driver.actor, { ...input, capacityAvailable: 25_000 })).rejects.toThrow("charge utile");
    await expect(publishTrip(driver.actor, { ...input, arrivalCity: "Paris" })).rejects.toThrow("Ville");
    await expect(publishTrip(driver.actor, { ...input, arrivalCity: "Tunis" })).rejects.toThrow("différentes");
  });
});

describe("trip life cycle", () => {
  it("start then complete moves the paid bookings along and pays the driver", async () => {
    const trip = await makeTrip(driver);
    const { id } = await createBooking(client, { tripId: trip.id, ...CARGO });
    await payBooking(client, { bookingId: id, method: "CASH" });

    await startTrip(driver.actor, { tripId: trip.id });
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "IN_TRANSIT" });

    await completeTrip(driver.actor, { tripId: trip.id });
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "DELIVERED" });
    expect(await prisma.payment.findUnique({ where: { bookingId: id } })).toMatchObject({ status: "SUCCESS" });
    expect(await prisma.driverProfile.findUnique({ where: { id: driver.profileId } })).toMatchObject({ totalTrips: 1 });
  });

  it("leaving closes what was not paid", async () => {
    const trip = await makeTrip(driver);
    await makeBooking(trip, client, "PAID");
    const unpaid = await makeBooking(trip, await makeClient(), "CONFIRMED");
    const { id: open } = await createBooking(await makeClient(), { tripId: trip.id, ...CARGO, offer: 300 });
    await startTrip(driver.actor, { tripId: trip.id });

    expect(await prisma.booking.findUnique({ where: { id: unpaid.id } })).toMatchObject({ status: "CANCELLED" });
    expect(await prisma.booking.findUnique({ where: { id: open }, include: { negotiation: true } })).toMatchObject({
      status: "NEGOTIATION_FAILED",
      negotiation: { status: "EXPIRED" },
    });
  });

  it("cannot start without a paid booking, nor be driven by someone else", async () => {
    const trip = await makeTrip(driver);
    await expect(startTrip(driver.actor, { tripId: trip.id })).rejects.toThrow("payée");
    await makeBooking(trip, client, "PAID");
    const other = await makeDriver();
    await expect(startTrip(other.actor, { tripId: trip.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(completeTrip(driver.actor, { tripId: trip.id })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("a truck cannot be on two trips at once", async () => {
    const [first, second] = [await makeTrip(driver), await makeTrip(driver)];
    await makeBooking(first, client, "PAID");
    await makeBooking(second, client, "PAID");
    await startTrip(driver.actor, { tripId: first.id });
    await expect(startTrip(driver.actor, { tripId: second.id })).rejects.toThrow("déjà en route");
  });

  it("cancelling frees the clients and refunds those who paid", async () => {
    const trip = await makeTrip(driver);
    const booking = await makeBooking(trip, client, "CONFIRMED");
    await cancelTrip(driver.actor, { tripId: trip.id });
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toMatchObject({ status: "CANCELLED" });

    const paidTrip = await makeTrip(driver);
    const { id } = await createBooking(client, { tripId: paidTrip.id, ...CARGO });
    await payBooking(client, { bookingId: id, method: "ONLINE" });
    await cancelTrip(driver.actor, { tripId: paidTrip.id });
    expect(await prisma.booking.findUnique({ where: { id }, include: { payment: true } })).toMatchObject({ status: "CANCELLED", payment: { status: "REFUNDED" } });
  });
});

describe("searchTrips", () => {
  it("filters by route, weight and date, and hides unavailable or unverified trips", async () => {
    const wanted = await makeTrip(driver);
    await makeTrip(driver, { arrivalCity: "Gabès" });
    await makeTrip(driver, { capacityAvailable: 1000 });
    await makeTrip(driver, { status: "FULL" });
    await makeTrip(driver, { departureDate: new Date(Date.now() - 2 * DAY_MS) });
    await makeTrip(await makeDriver({ isVerified: false }));

    const found = await searchTrips({ from: "tunis", to: "Sfax", weight: 4000 });
    expect(found.map((t) => t.id)).toEqual([wanted.id]);
    expect(await searchTrips({ from: "Tunis", to: "Sfax", date: new Date(Date.now() + 9 * DAY_MS) })).toEqual([]);
  });

  it("sorts by price and never exposes private driver data", async () => {
    await makeTrip(driver, { driverProposedPrice: 800 });
    await makeTrip(driver, { driverProposedPrice: 300 });
    const found = await searchTrips({ sort: "price" });
    expect(found.map((t) => t.price)).toEqual([300, 800]);
    expect(JSON.stringify(found)).not.toMatch(/password|email|phone|cinNumber/i);
  });
});
