"use client";

import { changePasswordAction, updateProfileAction } from "@/server/actions";
import { signInWithPassword } from "../ui/sign-in";
import { ActionForm, Field, PasswordField } from "../ui/form";

interface ProfileFormsProps {
  readonly name: string;
  readonly phoneNumber: string;
  readonly email: string;
}

export function ProfileForms({ name, phoneNumber, email }: ProfileFormsProps) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section className="panel p-5 sm:p-7">
        <h2 className="mb-6 text-xl">Coordonnées</h2>
        <ActionForm action={updateProfileAction} submit="Enregistrer" success="Profil mis à jour.">
          <Field label="Nom complet" name="name" defaultValue={name} autoComplete="name" required />
          <Field label="Téléphone" name="phoneNumber" type="tel" defaultValue={phoneNumber} autoComplete="tel" required />
          <p className="text-sm text-soft">Votre email de connexion est {email}.</p>
        </ActionForm>
      </section>
      <section className="panel p-5 sm:p-7">
        <h2 className="mb-6 text-xl">Mot de passe</h2>
        <ActionForm action={changePasswordAction} submit="Changer le mot de passe" success="Mot de passe changé. Vos autres appareils sont déconnectés."
          resetOnDone
          // The change closes every session, this one included: open a new one straight away.
          onDone={async (_data, form) => void (await signInWithPassword({ email, password: String(form.newPassword) }))}
        >
          <PasswordField label="Mot de passe actuel" name="currentPassword" autoComplete="current-password" required />
          <PasswordField label="Nouveau mot de passe" name="newPassword" autoComplete="new-password" hint="8 caractères minimum" minLength={8} required />
        </ActionForm>
      </section>
    </div>
  );
}
