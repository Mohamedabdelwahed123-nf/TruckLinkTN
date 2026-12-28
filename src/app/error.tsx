"use client";

import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ retry }: Readonly<{ error: unknown; retry: () => void }>) {
  return (
    <main id="contenu" className="m-auto max-w-xl px-4 py-16">
      <h1 className="text-4xl">Un incident sur la route</h1>
      <p className="mt-4 text-soft">La page n&apos;a pas pu se charger. Vos données ne sont pas perdues.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Réessayer</Button>
        <ButtonLink href="/" variant="outline">
          Accueil
        </ButtonLink>
      </div>
    </main>
  );
}
