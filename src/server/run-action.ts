import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { AppError } from "@/core/domain/errors";
import type { Actor } from "./actor";
import { getCurrentUser } from "./session";

export type ActionResult<T = undefined> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string; readonly fields?: Readonly<Record<string, string>> };

const UNEXPECTED = "Une erreur inattendue est survenue. Réessayez dans un instant.";

/** Runs a service as the signed-in user and turns failures into messages for the interface. */
export async function runAction<T>(service: (actor: Actor) => Promise<T>, { refresh = true } = {}): Promise<ActionResult<T>> {
  return toResult(async () => {
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Votre session a expiré. Reconnectez-vous.");
    const data = await service({ id: user.id, role: user.role });
    if (refresh) revalidatePath("/", "layout");
    return data;
  });
}

export async function toResult<T>(work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    if (error instanceof ZodError) {
      const fields = Object.fromEntries(error.issues.toReversed().map((issue) => [issue.path.join("."), issue.message]));
      return { ok: false, error: error.issues[0]?.message ?? "Données invalides.", fields };
    }
    console.error("[action]", error);
    return { ok: false, error: UNEXPECTED };
  }
}
