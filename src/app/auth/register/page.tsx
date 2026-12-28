import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { homeFor } from "@/lib/routes";
import { getCurrentUser } from "@/server/session";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Inscription" };

export default async function RegisterPage({ searchParams }: PageProps<"/auth/register">) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const { role } = await searchParams;

  return (
    <>
      <h1 className="text-4xl">Créer un compte</h1>
      <p className="mb-8 mt-2 text-soft">
        Déjà inscrit ?{" "}
        <Link href="/auth/login" className="link text-cream">
          Connectez-vous
        </Link>
      </p>
      <RegisterForm initialRole={role === "DRIVER" ? "DRIVER" : "CLIENT"} />
    </>
  );
}
