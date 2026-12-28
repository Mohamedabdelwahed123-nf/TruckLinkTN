import { compare } from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import type { Actor } from "@/server/actor";
import { changePassword, registerAccount, updateProfile, verifyCredentials } from "@/server/services/accounts";
import { approveDriver, changeUserRole, rejectDriver, settlePayment, verifyTruck } from "@/server/services/admin";
import { DOCUMENT_TYPES, readDocument, submitDocument } from "@/server/services/documents";
import { saveTruck } from "@/server/services/trucks";
import { makeAdmin, makeBooking, makeClient, makeDriver, makeTrip, resetDatabase, type DriverFixture } from "./fixtures";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const account = { firstName: "Amel", lastName: "Trabelsi", phoneNumber: "+216 22 111 222", email: "Amel@Test.tn", password: "Route-2026!", role: "CLIENT" as const };

let admin: Actor;
let client: Actor;
let driver: DriverFixture;

beforeEach(async () => {
  await resetDatabase();
  [admin, client, driver] = await Promise.all([makeAdmin(), makeClient(), makeDriver({ isVerified: false })]);
});

describe("accounts", () => {
  it("registers with a hashed password and a normalised email", async () => {
    await registerAccount(account);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "amel@test.tn" } });
    expect(user).toMatchObject({ name: "Amel Trabelsi", role: "CLIENT", phoneNumber: "+21622111222" });
    expect(await compare("Route-2026!", user.password ?? "")).toBe(true);
  });

  it("gives a new driver a profile, so onboarding can start", async () => {
    await registerAccount({ ...account, role: "DRIVER" });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "amel@test.tn" }, include: { driverProfile: true } });
    expect(user.driverProfile).toMatchObject({ isVerified: false });
  });

  it("refuses an email or a phone number already used", async () => {
    await registerAccount(account);
    await expect(registerAccount({ ...account, phoneNumber: "+216 22 999 999" })).rejects.toThrow("déjà utilisé");
    await expect(registerAccount({ ...account, email: "other@test.tn" })).rejects.toThrow("déjà utilisé");
  });

  it("checks credentials without revealing which part is wrong", async () => {
    await registerAccount(account);
    expect(await verifyCredentials("AMEL@test.tn", "Route-2026!")).toMatchObject({ name: "Amel Trabelsi", role: "CLIENT" });
    expect(await verifyCredentials("amel@test.tn", "wrong")).toBeNull();
    expect(await verifyCredentials("nobody@test.tn", "wrong")).toBeNull();
  });

  it("changes the password only with the current one", async () => {
    await registerAccount(account);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "amel@test.tn" } });
    await expect(changePassword(user, { currentPassword: "nope", newPassword: "Nouveau-2026" })).rejects.toThrow("actuel");
    await changePassword(user, { currentPassword: "Route-2026!", newPassword: "Nouveau-2026" });
    expect(await verifyCredentials("amel@test.tn", "Nouveau-2026")).not.toBeNull();
  });

  it("updates only the signed-in user's profile", async () => {
    await updateProfile(client, { name: "Nouveau Nom", phoneNumber: "55 123 456" });
    expect(await prisma.user.findUnique({ where: { id: client.id } })).toMatchObject({ name: "Nouveau Nom", phoneNumber: "+21655123456" });
  });
});

describe("driver file", () => {
  it("stores a document privately and waits for the admin", async () => {
    const { id } = await submitDocument(driver.actor, { type: "CIN_FRONT", bytes: PNG });
    expect(await prisma.document.findUnique({ where: { id } })).toMatchObject({ status: "PENDING", driverId: driver.profileId });

    expect((await readDocument(driver.actor, id)).contentType).toBe("image/png");
    expect((await readDocument(admin, id)).bytes.length).toBe(PNG.length);
    await expect(readDocument(client, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(readDocument((await makeDriver()).actor, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("trusts the content, not the file name", async () => {
    const html = new TextEncoder().encode("<script>alert(1)</script>");
    await expect(submitDocument(driver.actor, { type: "CIN_FRONT", bytes: html })).rejects.toThrow("Format");
  });

  it("sending a document again replaces the previous one", async () => {
    await submitDocument(driver.actor, { type: "INSURANCE", bytes: PNG });
    await submitDocument(driver.actor, { type: "INSURANCE", bytes: PNG });
    expect(await prisma.document.count({ where: { driverId: driver.profileId } })).toBe(1);
  });

  const sendAll = async () => {
    const documentIds: string[] = [];
    for (const type of DOCUMENT_TYPES) documentIds.push((await submitDocument(driver.actor, { type, bytes: PNG })).id);
    return documentIds;
  };
  const approve = (documentIds: string[]) => approveDriver(admin, { driverId: driver.profileId, documentIds });
  const profile = () => prisma.driverProfile.findUnique({ where: { id: driver.profileId }, include: { trucks: true } });

  it("the admin approves only a complete file, with its trucks", async () => {
    await expect(approve([])).rejects.toThrow("incomplet");
    await approve(await sendAll());
    expect(await profile()).toMatchObject({ isVerified: true, trucks: [{ isVerified: true }] });
    expect(await prisma.document.count({ where: { status: "VALID" } })).toBe(DOCUMENT_TYPES.length);
  });

  it("a document replaced after the admin looked at it is not approved unseen", async () => {
    const seen = await sendAll();
    await submitDocument(driver.actor, { type: "INSURANCE", bytes: PNG });
    await expect(approve(seen)).rejects.toThrow("changé");
    expect(await profile()).toMatchObject({ isVerified: false });
  });

  it("an approved document cannot be swapped by the driver", async () => {
    await approve(await sendAll());
    await expect(submitDocument(driver.actor, { type: "CIN_FRONT", bytes: PNG })).rejects.toThrow("déjà validé");
  });

  it("withdrawing the approval explains why, refuses the documents and cancels open trips", async () => {
    await approve(await sendAll());
    const open = await makeTrip(driver);
    await rejectDriver(admin, { driverId: driver.profileId, note: "Assurance falsifiée" });
    expect(await profile()).toMatchObject({ isVerified: false });
    expect(await prisma.document.count({ where: { status: "INVALID", adminNotes: "Assurance falsifiée" } })).toBe(DOCUMENT_TYPES.length);
    expect(await prisma.trip.findUnique({ where: { id: open.id } })).toMatchObject({ status: "CANCELLED" });
  });

  it("changing what a truck is requires a new check", async () => {
    const { truck, actor } = await makeDriver();
    const input = { id: truck.id, vin: truck.vin, brand: "Volvo", model: "FH", year: 2022, payloadMax: 20, truckType: "Bâché" as const };
    const checked = async () => (await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })).isVerified;

    await saveTruck(actor, { ...input, model: "FH 500" });
    expect(await checked()).toBe(true);
    await saveTruck(actor, { ...input, payloadMax: 40 });
    expect(await checked()).toBe(false);
    await expect(verifyTruck(actor, { truckId: truck.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await verifyTruck(admin, { truckId: truck.id });
    expect(await checked()).toBe(true);
  });

  it("a driver edits only their own trucks", async () => {
    const input = { vin: "VF1TEST0001", brand: "MAN", model: "TGX", year: 2023, payloadMax: 24, truckType: "Plateau" as const };
    const { id } = await saveTruck(driver.actor, input);
    await saveTruck(driver.actor, { ...input, id, brand: "Scania" });
    expect(await prisma.truck.findUnique({ where: { id } })).toMatchObject({ brand: "Scania" });

    const other = await makeDriver();
    await expect(saveTruck(other.actor, { ...input, id, vin: "X-OTHER" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(saveTruck(other.actor, input)).rejects.toThrow("existe déjà");
  });
});

describe("administration", () => {
  it("every admin action is closed to other roles", async () => {
    for (const actor of [client, driver.actor]) {
      await expect(approveDriver(actor, { driverId: driver.profileId, documentIds: [] })).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(rejectDriver(actor, { driverId: driver.profileId, note: "x" })).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(settlePayment(actor, { paymentId: "x" })).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(changeUserRole(actor, { userId: actor.id, role: "ADMIN" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
  });

  it("settles a delivered payment once", async () => {
    const booking = await makeBooking(await makeTrip(driver), client, "PAID");
    const settle = () => settlePayment(admin, { paymentId: payment.id });
    const payment = await prisma.payment.create({ data: { bookingId: booking.id, amount: 500, adminCommission: 25, status: "SUCCESS" } });
    await expect(settle(), "not delivered yet").rejects.toMatchObject({ code: "CONFLICT" });
    await prisma.booking.update({ where: { id: booking.id }, data: { status: "DELIVERED" } });
    await settle();
    expect(await prisma.payment.findUnique({ where: { id: payment.id } })).toMatchObject({ settlementStatus: "SETTLED" });
    await expect(settle()).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("promoting to driver creates the profile; an admin cannot demote themself", async () => {
    await changeUserRole(admin, { userId: client.id, role: "DRIVER" });
    expect(await prisma.driverProfile.count({ where: { userId: client.id } })).toBe(1);
    await expect(changeUserRole(admin, { userId: admin.id, role: "CLIENT" })).rejects.toThrow("votre propre");
  });

  it("demoting a driver cancels their open trips, but waits for the one on the road", async () => {
    const working = await makeDriver();
    const [open, moving] = [await makeTrip(working), await makeTrip(working, { status: "IN_PROGRESS" })];
    const demote = () => changeUserRole(admin, { userId: working.actor.id, role: "CLIENT" });
    await expect(demote()).rejects.toThrow("en route");
    await prisma.trip.update({ where: { id: moving.id }, data: { status: "COMPLETED" } });
    await demote();
    expect(await prisma.trip.findUnique({ where: { id: open.id } })).toMatchObject({ status: "CANCELLED" });
    expect(await prisma.driverProfile.findUnique({ where: { id: working.profileId } })).toMatchObject({ isVerified: false });
  });
});
