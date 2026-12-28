"use client";

import { ActionForm, Field, PasswordField } from "@/components/ui/form";
import { reloadSignedIn, signInWithPassword } from "@/components/ui/sign-in";

export function LoginForm() {
  return (
    <ActionForm action={signInWithPassword} submit="Se connecter" arrow onDone={reloadSignedIn}>
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField label="Mot de passe" name="password" autoComplete="current-password" required />
    </ActionForm>
  );
}
