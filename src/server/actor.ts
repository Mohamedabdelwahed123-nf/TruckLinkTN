import type { Role } from "@prisma/client";
import { AppError } from "@/core/domain/errors";

/** The signed-in user on whose behalf a service runs. Always built from the session. */
export interface Actor {
  readonly id: string;
  readonly role: Role;
}

export function assertRole(actor: Actor, role: Role): void {
  if (actor.role !== role) throw new AppError("FORBIDDEN", "Vous n'avez pas accès à cette action.");
}
