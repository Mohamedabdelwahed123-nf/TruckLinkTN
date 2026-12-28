import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { getPaymentLines, getAdminBookings, getAdminDrivers, getAdminOverview, getAdminPayments, getAdminUsers } from "@/server/queries/admin";
import { getClientBooking, getClientBookings, getProfile } from "@/server/queries/client";
import { getDriverFile, getDriverNegotiations, getDriverPayments, getDriverTrips } from "@/server/queries/driver";
import { getTrip } from "@/server/queries/search";
import { DAY_MS, makeAdmin, makeBooking, makeClient, makeDriver, makeTrip, resetDatabase } from "./fixtures";

const CLIENT_PHONE = "+21622000001";
const DRIVER_PHONE = "+21655000001";

beforeEach(resetDatabase);

async function scenario(status: "CONFIRMED" | "PAID" | "PENDING_NEGOTIATION") {
  const [client, driver] = [await makeClient(), await makeDriver()];
  await prisma.user.update({ where: { id: client.id }, data: { phoneNumber: CLIENT_PHONE } });
  await prisma.user.update({ where: { id: driver.actor.id }, data: { phoneNumber: DRIVER_PHONE } });
  const trip = await makeTrip(driver);
  return { client, driver, trip, booking: await makeBooking(trip, client, status) };
}

describe("bookings are private", () => {
  it("shows a client only their own bookings", async () => {
    const { client, booking } = await scenario("CONFIRMED");
    const stranger = await makeClient();

    expect((await getClientBookings(client)).map(({ id }) => id)).toEqual([booking.id]);
    expect(await getClientBookings(stranger)).toEqual([]);
    expect(await getClientBooking(stranger, booking.id)).toBeNull();
  });

  it("shows a driver only their own trips, offers and payments", async () => {
    const { driver, trip, booking } = await scenario("PENDING_NEGOTIATION");
    await prisma.payment.create({ data: { bookingId: booking.id, amount: 500, adminCommission: 25, paymentMethod: "ONLINE", status: "SUCCESS" } });
    const other = await makeDriver();

    expect((await getDriverTrips(driver.actor)).map(({ id }) => id)).toEqual([trip.id]);
    expect(await getDriverNegotiations(driver.actor)).toHaveLength(1);
    expect(await getDriverPayments(driver.actor)).toMatchObject([{ amount: 500, net: 475 }]);
    expect(await getDriverTrips(other.actor)).toEqual([]);
    expect(await getDriverNegotiations(other.actor)).toEqual([]);
    expect(await getDriverPayments(other.actor)).toEqual([]);
  });
});

describe("phone numbers", () => {
  it("stay hidden from both sides until the booking is paid", async () => {
    const { client, driver, booking } = await scenario("CONFIRMED");
    expect((await getClientBooking(client, booking.id))?.trip.driver.user.phoneNumber).toBeNull();
    expect((await getClientBookings(client))[0].trip.driver.user.phoneNumber).toBeNull();
    expect((await getDriverTrips(driver.actor))[0].bookings[0].client.phoneNumber).toBeNull();
  });

  it("are exchanged once it is paid", async () => {
    const { client, driver, booking } = await scenario("PAID");
    expect((await getClientBooking(client, booking.id))?.trip.driver.user.phoneNumber).toBe(DRIVER_PHONE);
    expect((await getDriverTrips(driver.actor))[0].bookings[0].client.phoneNumber).toBe(CLIENT_PHONE);
  });
});

describe("driver file and profile", () => {
  it("is empty for an account without a driver profile", async () => {
    expect(await getDriverFile(await makeClient())).toEqual({ isVerified: false, rating: 0, totalTrips: 0, documents: [], trucks: [] });
  });
  it("lists the trucks of a driver", async () => {
    const driver = await makeDriver();
    expect((await getDriverFile(driver.actor)).trucks).toMatchObject([{ id: driver.truck.id }]);
  });
  it("returns the profile without the password", async () => {
    expect(Object.keys(await getProfile(await makeClient())).sort()).toEqual(["createdAt", "email", "name", "phoneNumber"]);
  });
});

describe("public trip page", () => {
  it("shows the driver's reviews but no contact details", async () => {
    const { client, driver, trip, booking } = await scenario("PAID");
    await prisma.review.create({ data: { bookingId: booking.id, authorId: client.id, targetId: driver.actor.id, rating: 5, comment: "Parfait" } });
    const found = await getTrip(trip.id);
    expect(found?.reviews).toMatchObject([{ rating: 5, comment: "Parfait" }]);
    expect(JSON.stringify(found)).not.toContain(DRIVER_PHONE);
  });
  it("hides past trips and unverified drivers", async () => {
    const past = await makeTrip(await makeDriver(), { departureDate: new Date(Date.now() - 2 * DAY_MS) });
    const unverified = await makeTrip(await makeDriver({ isVerified: false }));
    expect(await getTrip(past.id)).toBeNull();
    expect(await getTrip(unverified.id)).toBeNull();
  });
});

describe("admin views", () => {
  const views = { getAdminOverview, getAdminDrivers, getAdminUsers, getAdminBookings, getAdminPayments, getPaymentLines };

  it.each(Object.entries(views))("%s refuses clients and drivers", async (_name, view) => {
    await expect(view(await makeClient())).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(view((await makeDriver()).actor)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("counts accounts, trips and unsettled payments", async () => {
    const { booking } = await scenario("PAID");
    await prisma.booking.update({ where: { id: booking.id }, data: { status: "DELIVERED" } });
    await prisma.payment.create({ data: { bookingId: booking.id, amount: 500, adminCommission: 25, paymentMethod: "ONLINE", status: "SUCCESS" } });
    const admin = await makeAdmin();
    expect(await getAdminOverview(admin)).toMatchObject({ clients: 1, drivers: 1, pendingDrivers: 0, openTrips: 1, movingTrips: 0, bookings: 1, unsettledPayments: 1 });
    expect(await getAdminPayments(admin)).toHaveLength(1);
    expect(await getAdminBookings(admin)).toHaveLength(1);
    expect(await getAdminDrivers(admin)).toHaveLength(1);
  });

  it("finds accounts by name whatever the case, without passwords", async () => {
    await scenario("PAID");
    const found = await getAdminUsers(await makeAdmin(), " chauffeur ");
    expect(found).toHaveLength(1);
    expect(found[0]).not.toHaveProperty("password");
  });
});
