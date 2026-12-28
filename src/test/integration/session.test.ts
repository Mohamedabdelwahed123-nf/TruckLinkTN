import type { CredentialsConfig } from "next-auth/providers/credentials";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/core/domain/errors";
import { authOptions, LOGIN_BLOCKED } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as actions from "@/server/actions";
import type { Actor } from "@/server/actor";
import { toResult } from "@/server/run-action";
import { changePassword, registerAccount } from "@/server/services/accounts";
import { getCurrentUser, requireUser } from "@/server/session";
import { CARGO, makeAdmin, makeClient, makeDriver, makeTrip, resetDatabase } from "./fixtures";

const { getServerSession } = vi.hoisted(() => ({ getServerSession: vi.fn() }));
vi.mock("next-auth", () => ({ getServerSession }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const signInAs = (actor: Pick<Actor, "id"> | null) => getServerSession.mockResolvedValue(actor && { user: { id: actor.id } });
const login = (email: string, password: string, address = "192.0.2.1") =>
  // next-auth keeps the function we wrote under `options`.
  (authOptions.providers[0] as unknown as { options: CredentialsConfig }).options.authorize({ email, password }, { headers: { "x-forwarded-for": address } } as never);

beforeEach(async () => {
  await resetDatabase();
  signInAs(null);
});

describe("requireUser", () => {
  it("sends visitors to the login page and remembers where they were going", async () => {
    await expect(requireUser("DRIVER", "/driver/trips")).rejects.toThrow("redirect:/auth/login?next=%2Fdriver%2Ftrips");
  });
  it("sends another role to its own area", async () => {
    signInAs(await makeClient());
    await expect(requireUser("ADMIN", "/admin")).rejects.toThrow("redirect:/client/dashboard");
  });
  it("uses the role in the database, not the one in the cookie", async () => {
    const admin = await makeAdmin();
    getServerSession.mockResolvedValue({ user: { id: admin.id, role: "ADMIN" } });
    await prisma.user.update({ where: { id: admin.id }, data: { role: "CLIENT" } });
    await expect(requireUser("ADMIN", "/admin")).rejects.toThrow("redirect:/client/dashboard");
  });
  it("treats a deleted account as signed out", async () => {
    signInAs({ id: "gone" });
    expect(await getCurrentUser()).toBeNull();
  });
});

describe("actions", () => {
  const signedInOnly = Object.entries(actions).filter(([name]) => name !== "registerAction");

  it.each(signedInOnly)("%s refuses visitors", async (_name, action) => {
    const result = await (action as (input: unknown) => Promise<unknown>)({});
    expect(result).toEqual({ ok: false, error: "Votre session a expiré. Reconnectez-vous." });
  });

  it.each(["approveDriverAction", "rejectDriverAction", "verifyTruckAction", "settlePaymentAction", "changeUserRoleAction"] as const)(
    "%s refuses a client",
    async (name) => {
      signInAs(await makeClient());
      const input = { driverId: "x", documentIds: [], truckId: "x", paymentId: "x", userId: "x", role: "ADMIN", note: "non" };
      expect(await actions[name](input as never)).toMatchObject({ ok: false });
    },
  );

  it("books a trip for the signed-in client", async () => {
    const [client, trip] = [await makeClient(), await makeTrip(await makeDriver())];
    signInAs(client);
    expect(await actions.createBookingAction({ ...CARGO, tripId: trip.id })).toMatchObject({ ok: true });
    expect(await prisma.booking.count({ where: { clientId: client.id } })).toBe(1);
  });

  it("explains an empty upload", async () => {
    signInAs((await makeDriver()).actor);
    expect(await actions.submitDocumentAction(new FormData())).toEqual({ ok: false, error: "Choisissez un fichier." });
  });

  it("returns one message per wrong field", async () => {
    const result = await actions.registerAction({ firstName: "", lastName: "", phoneNumber: "1", email: "non", password: "x", role: "CLIENT" });
    expect(result.ok ? [] : Object.keys(result.fields ?? {}).sort()).toEqual(["email", "firstName", "lastName", "password", "phoneNumber"]);
  });
});

describe("toResult", () => {
  it("keeps messages meant for the user and hides everything else", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await toResult(async () => Promise.reject(new AppError("CONFLICT", "Trop tard.")))).toEqual({ ok: false, error: "Trop tard." });
    const hidden = await toResult(async () => Promise.reject(new Error("mot de passe SQL")));
    expect(JSON.stringify(hidden)).not.toContain("SQL");
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe("login", () => {
  const account = { firstName: "Amel", lastName: "Trabelsi", phoneNumber: "22111222", email: "amel@test.tn", password: "Route-2026!", role: "CLIENT" as const };

  it("accepts the right password and refuses a wrong or empty one", async () => {
    await registerAccount(account);
    expect(await login(account.email, account.password)).toMatchObject({ role: "CLIENT" });
    expect(await login(account.email, "faux")).toBeNull();
    expect(await login(account.email, "")).toBeNull();
  });

  it("blocks an email after repeated failures", async () => {
    // All at once: the limit must also hold for parallel guesses.
    const guesses = await Promise.allSettled(Array.from({ length: 12 }, () => login("cible@test.tn", "faux")));
    expect(guesses.filter(({ status }) => status === "fulfilled")).toHaveLength(8);
    await expect(login("CIBLE@test.tn", "faux")).rejects.toThrow(LOGIN_BLOCKED);
  });

  it("lets the real owner in from another address after someone else's failures", async () => {
    await registerAccount(account);
    await Promise.allSettled(Array.from({ length: 9 }, () => login(account.email, "faux", "203.0.113.9")));
    expect(await login(account.email, account.password, "198.51.100.7")).toMatchObject({ role: "CLIENT" });
  });

  it("closes older sessions when the password changes", async () => {
    await registerAccount(account);
    const user = await login(account.email, account.password);
    const jwt = authOptions.callbacks?.jwt;
    const token = await jwt?.({ token: {}, user } as never);
    expect(await jwt?.({ token } as never)).toMatchObject({ id: user?.id });

    await changePassword({ id: user?.id ?? "", role: "CLIENT" }, { currentPassword: account.password, newPassword: "Nouvelle-2027!" });
    expect(await jwt?.({ token } as never)).toEqual({});
  });

  it("carries the id and role from the token to the session", async () => {
    const { jwt, session } = authOptions.callbacks ?? {};
    const token = await jwt?.({ token: {}, user: { id: "u1", role: "DRIVER" } } as never);
    expect(token).toMatchObject({ id: "u1", role: "DRIVER" });
    expect(await session?.({ session: { user: { name: "Sami" } }, token } as never)).toMatchObject({ user: { name: "Sami", id: "u1", role: "DRIVER" } });
  });
});
