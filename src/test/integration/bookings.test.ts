import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import type { Actor } from "@/server/actor";
import { answerOffer, cancelBooking, createBooking, payBooking, reviewBooking } from "@/server/services/bookings";
import { CARGO, DAY_MS, makeBooking, makeClient, makeDriver, makeTrip, resetDatabase, type DriverFixture } from "./fixtures";

let client: Actor;
let stranger: Actor;
let driver: DriverFixture;

beforeEach(async () => {
  await resetDatabase();
  [client, stranger, driver] = await Promise.all([makeClient(), makeClient(), makeDriver()]);
});

describe("createBooking", () => {
  it("confirms at the asked price and reserves the capacity", async () => {
    const trip = await makeTrip(driver);
    const { id } = await createBooking(client, { tripId: trip.id, ...CARGO });

    const booking = await prisma.booking.findUniqueOrThrow({ where: { id }, include: { trip: true } });
    expect(booking).toMatchObject({ clientId: client.id, status: "CONFIRMED", agreedPrice: 500, cargoType: "Palettes", weight: 4000 });
    expect(booking.trip.capacityAvailable).toBe(6000);
  });

  it("opens a negotiation for a lower offer, without reserving capacity", async () => {
    const trip = await makeTrip(driver);
    const { id } = await createBooking(client, { tripId: trip.id, ...CARGO, offer: 420 });

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id },
      include: { trip: true, negotiation: { include: { offers: true } } },
    });
    expect(booking).toMatchObject({ status: "PENDING_NEGOTIATION", requestedPrice: 420, agreedPrice: null });
    expect(booking.negotiation?.offers).toMatchObject([{ amount: 420, proposedBy: "CLIENT", status: "PENDING" }]);
    expect(booking.trip.capacityAvailable).toBe(10_000);
  });

  it("never charges more than the asked price", async () => {
    const trip = await makeTrip(driver);
    const { id } = await createBooking(client, { tripId: trip.id, ...CARGO, offer: 900 });
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "CONFIRMED", agreedPrice: 500 });
  });

  it("refuses cargo heavier than the free capacity", async () => {
    const trip = await makeTrip(driver, { capacityAvailable: 3000 });
    await expect(createBooking(client, { tripId: trip.id, ...CARGO })).rejects.toThrow("capacité");
  });

  it("marks the trip full when the last kilo is taken", async () => {
    const trip = await makeTrip(driver, { capacityAvailable: 4000 });
    await createBooking(client, { tripId: trip.id, ...CARGO });
    expect(await prisma.trip.findUnique({ where: { id: trip.id } })).toMatchObject({ status: "FULL", capacityAvailable: 0 });
  });

  it("two clients cannot both take the last place", async () => {
    const trip = await makeTrip(driver, { capacityAvailable: 5000 });
    const results = await Promise.allSettled([
      createBooking(client, { tripId: trip.id, ...CARGO }),
      createBooking(stranger, { tripId: trip.id, ...CARGO }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).capacityAvailable).toBe(1000);
  });

  it("refuses a second open booking on the same trip", async () => {
    const trip = await makeTrip(driver);
    await createBooking(client, { tripId: trip.id, ...CARGO });
    await expect(createBooking(client, { tripId: trip.id, ...CARGO })).rejects.toThrow("déjà une réservation");
  });

  it("refuses a trip that has left or a derisory offer", async () => {
    const past = await makeTrip(driver, { departureDate: new Date(Date.now() - 3 * 86_400_000) });
    await expect(createBooking(client, { tripId: past.id, ...CARGO })).rejects.toThrow("plus disponible");
    const trip = await makeTrip(driver);
    await expect(createBooking(client, { tripId: trip.id, ...CARGO, offer: 5 })).rejects.toThrow("trop basse");
  });

  it("is reserved to clients", async () => {
    const trip = await makeTrip(driver);
    await expect(createBooking(driver.actor, { tripId: trip.id, ...CARGO })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("answerOffer", () => {
  async function negotiate() {
    const trip = await makeTrip(driver);
    const { id } = await createBooking(client, { tripId: trip.id, ...CARGO, offer: 420 });
    return { id, tripId: trip.id };
  }

  it("driver accepts: the client's price becomes the agreed price", async () => {
    const { id, tripId } = await negotiate();
    await answerOffer(driver.actor, { bookingId: id, action: "ACCEPT" });
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "CONFIRMED", agreedPrice: 420 });
    expect(await prisma.trip.findUnique({ where: { id: tripId } })).toMatchObject({ capacityAvailable: 6000 });
  });

  it("driver counters, then the client accepts the counter-offer", async () => {
    const { id } = await negotiate();
    await answerOffer(driver.actor, { bookingId: id, action: "COUNTER", amount: 460, message: "Péage compris" });
    await answerOffer(client, { bookingId: id, action: "ACCEPT" });

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id },
      include: { negotiation: { include: { offers: { orderBy: { createdAt: "asc" } } } } },
    });
    expect(booking).toMatchObject({ status: "CONFIRMED", agreedPrice: 460 });
    expect(booking.negotiation).toMatchObject({ status: "ACCEPTED", finalAgreedPrice: 460 });
    expect(booking.negotiation?.offers.map((o) => [o.amount, o.status])).toEqual([[420, "COUNTERED"], [460, "ACCEPTED"]]);
  });

  it("rejecting closes the booking", async () => {
    const { id } = await negotiate();
    await answerOffer(driver.actor, { bookingId: id, action: "REJECT" });
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "NEGOTIATION_FAILED" });
  });

  it("nobody outside the negotiation can answer, nor accept their own offer", async () => {
    const { id } = await negotiate();
    const otherDriver = await makeDriver();
    await expect(answerOffer(stranger, { bookingId: id, action: "ACCEPT" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(answerOffer(otherDriver.actor, { bookingId: id, action: "ACCEPT" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(answerOffer(client, { bookingId: id, action: "ACCEPT" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("cannot be accepted once the driver is no longer verified", async () => {
    const { id } = await negotiate();
    await prisma.driverProfile.update({ where: { id: driver.profileId }, data: { isVerified: false } });
    await expect(answerOffer(driver.actor, { bookingId: id, action: "ACCEPT" })).rejects.toThrow("plus disponible");
  });

  it("does not accept when the capacity has gone meanwhile, and keeps the negotiation open", async () => {
    const { id, tripId } = await negotiate();
    await prisma.trip.update({ where: { id: tripId }, data: { capacityAvailable: 100 } });
    await expect(answerOffer(driver.actor, { bookingId: id, action: "ACCEPT" })).rejects.toThrow("capacité");
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "PENDING_NEGOTIATION" });
  });
});

describe("payBooking", () => {
  it("online: records the payment with the commission and marks the booking paid", async () => {
    const booking = await makeBooking(await makeTrip(driver), client, "CONFIRMED", 400);
    await payBooking(client, { bookingId: booking.id, method: "ONLINE" });

    const paid = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id }, include: { payment: true } });
    expect(paid.status).toBe("PAID");
    expect(paid.payment).toMatchObject({ amount: 400, adminCommission: 20, paymentMethod: "ONLINE", status: "SUCCESS", settlementStatus: "PENDING" });
    expect(paid.payment?.transactionId).toMatch(/^SIM-/);
  });

  it("cash: the money is only counted at delivery", async () => {
    const booking = await makeBooking(await makeTrip(driver), client, "CONFIRMED", 400);
    await payBooking(client, { bookingId: booking.id, method: "CASH" });
    expect(await prisma.payment.findUnique({ where: { bookingId: booking.id } })).toMatchObject({ status: "PENDING", paymentMethod: "CASH" });
  });

  it("cannot be paid twice, even with two clicks at once", async () => {
    const booking = await makeBooking(await makeTrip(driver), client, "CONFIRMED");
    const results = await Promise.allSettled([
      payBooking(client, { bookingId: booking.id, method: "ONLINE" }),
      payBooking(client, { bookingId: booking.id, method: "ONLINE" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.payment.count()).toBe(1);
  });

  it.each([
    ["the departure day has passed", { departureDate: new Date(Date.now() - 2 * DAY_MS) }],
    ["the trip was cancelled", { status: "CANCELLED" as const }],
  ])("is refused when %s", async (_why, data) => {
    const booking = await makeBooking(await makeTrip(driver, data), client, "CONFIRMED");
    await expect(payBooking(client, { bookingId: booking.id, method: "ONLINE" })).rejects.toThrow("plus disponible");
  });

  it("only the owner can pay", async () => {
    const booking = await makeBooking(await makeTrip(driver), client, "CONFIRMED");
    await expect(payBooking(stranger, { bookingId: booking.id, method: "CASH" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("cancelBooking", () => {
  it("gives the capacity back and reopens a full trip", async () => {
    const trip = await makeTrip(driver, { capacityAvailable: 4000 });
    const { id } = await createBooking(client, { tripId: trip.id, ...CARGO });
    await cancelBooking(client, { bookingId: id });
    expect(await prisma.booking.findUnique({ where: { id } })).toMatchObject({ status: "CANCELLED" });
    expect(await prisma.trip.findUnique({ where: { id: trip.id } })).toMatchObject({ status: "AVAILABLE", capacityAvailable: 4000 });
  });

  it.each([["ONLINE", "REFUNDED"], ["CASH", "FAILED"]] as const)("once paid (%s), either side can cancel before departure: payment %s", async (method, status) => {
    for (const actor of [client, driver.actor]) {
      const trip = await makeTrip(driver);
      const { id } = await createBooking(client, { tripId: trip.id, ...CARGO });
      await payBooking(client, { bookingId: id, method });
      await cancelBooking(actor, { bookingId: id });
      expect(await prisma.booking.findUnique({ where: { id }, include: { payment: true } })).toMatchObject({ status: "CANCELLED", payment: { status } });
      expect(await prisma.trip.findUnique({ where: { id: trip.id } })).toMatchObject({ capacityAvailable: 10_000 });
    }
  });

  it("is impossible once on the road, or for someone else", async () => {
    const trip = await makeTrip(driver);
    const moving = await makeBooking(trip, client, "IN_TRANSIT");
    await expect(cancelBooking(client, { bookingId: moving.id })).rejects.toThrow("ne peut plus être annulée");
    const open = await makeBooking(trip, client, "CONFIRMED");
    await expect(cancelBooking(stranger, { bookingId: open.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("reviewBooking", () => {
  it("stores one review and updates the driver's average", async () => {
    const trip = await makeTrip(driver, { status: "COMPLETED" });
    const first = await makeBooking(trip, client, "DELIVERED");
    const second = await makeBooking(trip, stranger, "DELIVERED");
    await reviewBooking(client, { bookingId: first.id, rating: 5, comment: "Parfait" });
    await reviewBooking(stranger, { bookingId: second.id, rating: 4 });

    expect((await prisma.driverProfile.findUniqueOrThrow({ where: { id: driver.profileId } })).rating).toBe(4.5);
    await expect(reviewBooking(client, { bookingId: first.id, rating: 1 })).rejects.toThrow("déjà");
  });

  it("requires a delivered booking", async () => {
    const booking = await makeBooking(await makeTrip(driver), client, "PAID");
    await expect(reviewBooking(client, { bookingId: booking.id, rating: 5 })).rejects.toThrow("livrée");
  });
});
