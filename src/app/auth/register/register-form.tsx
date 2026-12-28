"use client";

import { ActionForm, Field, PasswordField } from "@/components/ui/form";
import { reloadSignedIn, signInWithPassword } from "@/components/ui/sign-in";
import { registerAction } from "@/server/actions";

const ROLES = [
  { value: "CLIENT", label: "J'envoie", text: "Je cherche un camion" },
  { value: "DRIVER", label: "Je conduis", text: "Je propose mes trajets" },
] as const;

export function RegisterForm({ initialRole }: Readonly<{ initialRole: "CLIENT" | "DRIVER" }>) {
  return (
    <ActionForm
      action={registerAction}
      submit="Créer mon compte"
      success="Compte créé."
      arrow
      onDone={async (_data, form) => {
        await signInWithPassword(form);
        reloadSignedIn();
      }}
    >
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Type de compte</legend>
        {ROLES.map(({ value, label, text }) => (
          <label
            key={value}
            className="cursor-pointer rounded-field border border-line-strong p-4 transition-colors hover:border-soft has-checked:border-amber has-checked:bg-amber-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber"
          >
            <input type="radio" name="role" value={value} defaultChecked={value === initialRole} className="sr-only" />
            <span className="block text-lg font-medium">{label}</span>
            <span className="text-sm text-soft">{text}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Prénom" name="firstName" autoComplete="given-name" required />
        <Field label="Nom" name="lastName" autoComplete="family-name" required />
      </div>
      <Field label="Téléphone" name="phoneNumber" type="tel" autoComplete="tel" placeholder="22 123 456" required />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField label="Mot de passe" name="password" autoComplete="new-password" hint="8 caractères minimum" minLength={8} required />
    </ActionForm>
  );
}
