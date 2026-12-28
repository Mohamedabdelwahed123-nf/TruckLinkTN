import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { homeFor, safeReturnPath } from "@/lib/routes";
import { getCurrentUser } from "@/server/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: PageProps<"/auth/login">) {
  const { next } = await searchParams;
  const returnTo = safeReturnPath(typeof next === "string" ? next : undefined);
  const user = await getCurrentUser();
  if (user) redirect(returnTo ?? homeFor(user.role));

  return (
    <>
      <h1 className="text-4xl">Bon retour</h1>
      <p className="mb-8 mt-2 text-soft">
        Pas encore de compte ?{" "}
        <Link href={`/auth/register${returnTo ? `?next=${encodeURIComponent(returnTo)}` : ""}`} className="link text-cream">
          Inscrivez-vous
        </Link>
      </p>
      <LoginForm />
    </>
  );
}
