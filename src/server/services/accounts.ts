import "server-only";
import { createHash } from "node:crypto";
import type { Role } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import type { z } from "zod";
import { AppError } from "@/core/domain/errors";
import { prisma } from "@/lib/prisma";
import type { Actor } from "../actor";
import { isUniqueViolation } from "../prisma-errors";
import { changePasswordSchema, profileSchema, registerSchema } from "../schemas";

const HASH_ROUNDS = 12;
/** Hash of a random value: comparing against it keeps the response time equal for unknown emails. */
const DUMMY_HASH = "$2b$12$S4JpKrdC1An4oSphM4RofeO.hW3b0QF8rJbFnu3ocoOsd2vlvpAD.";

export interface SignedInUser {
  readonly id: string;
  readonly name: string | null;
  readonly email: string | null;
  readonly role: Role;
  /** Changes with the password, so older sessions can be told apart. */
  readonly stamp: string;
}

const stampOf = (passwordHash: string): string => createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);

export async function isSessionCurrent(userId: string, stamp: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { password: true } });
  return Boolean(user?.password) && stampOf(user?.password ?? "") === stamp;
}

const alreadyUsed = () => new AppError("CONFLICT", "Cet email ou ce numéro de téléphone est déjà utilisé.");

export async function registerAccount(raw: z.input<typeof registerSchema>): Promise<void> {
  const { firstName, lastName, password, ...account } = registerSchema.parse(raw);
  try {
    await prisma.user.create({
      data: {
        ...account,
        name: `${firstName} ${lastName}`,
        password: await hash(password, HASH_ROUNDS),
        driverProfile: account.role === "DRIVER" ? { create: {} } : undefined,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw alreadyUsed();
    throw error;
  }
}

/** Returns null for a wrong email and for a wrong password alike. */
export async function verifyCredentials(email: string, password: string): Promise<SignedInUser | null> {
  const typed = email.trim();
  const user =
    (await prisma.user.findUnique({ where: { email: typed.toLowerCase() } })) ??
    // Accounts created before emails were normalised.
    (await prisma.user.findUnique({ where: { email: typed } }));

  const matches = await compare(password, user?.password ?? DUMMY_HASH);
  if (!user?.password || !matches) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, stamp: stampOf(user.password) };
}

export async function updateProfile(actor: Actor, raw: z.input<typeof profileSchema>): Promise<void> {
  const data = profileSchema.parse(raw);
  try {
    await prisma.user.update({ where: { id: actor.id }, data });
  } catch (error) {
    if (isUniqueViolation(error)) throw alreadyUsed();
    throw error;
  }
}

export async function changePassword(actor: Actor, raw: z.input<typeof changePasswordSchema>): Promise<void> {
  const { currentPassword, newPassword } = changePasswordSchema.parse(raw);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: actor.id } });
  if (!user.password || !(await compare(currentPassword, user.password))) {
    throw new AppError("INVALID", "Le mot de passe actuel est incorrect.");
  }
  await prisma.user.update({ where: { id: user.id }, data: { password: await hash(newPassword, HASH_ROUNDS) } });
}
