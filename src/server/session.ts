import "server-only";
import type { Role } from "@prisma/client";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { cache } from "react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { homeFor } from "@/lib/routes";
import type { Actor } from "./actor";

export interface CurrentUser extends Actor {
  readonly name: string;
  readonly email: string;
}

/**
 * The signed-in user, read again from the database on each request, so a deleted
 * account or a changed role takes effect immediately rather than when the cookie expires.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true },
  });
  return user && { ...user, name: user.name ?? "Utilisateur", email: user.email ?? "" };
});

/** For pages: sends visitors to the login page and other roles to their own area. */
export async function requireUser(role: Role, returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(returnTo)}`);
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}
