import { signIn } from "next-auth/react";
import type { ActionResult } from "@/server/run-action";

const BLOCKED = "Trop d'essais. Réessayez dans dix minutes.";
const REFUSED = "Email ou mot de passe incorrect.";

interface Credentials {
  readonly email?: string;
  readonly password?: string;
}

export async function signInWithPassword({ email, password }: Credentials): Promise<ActionResult<null>> {
  const response = await signIn("credentials", { email, password, redirect: false });
  if (response?.ok && !response.error) return { ok: true, data: null };
  return { ok: false, error: response?.error === "TooManyAttempts" ? BLOCKED : REFUSED };
}

/** Full page load: the login page then sends each role to the right place. */
export const reloadSignedIn = (): void => window.location.assign(`/auth/login${window.location.search}`);
