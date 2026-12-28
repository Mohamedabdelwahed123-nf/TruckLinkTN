import { TruckArt } from "@/components/trip/truck-art";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="contenu" className="m-auto flex max-w-xl flex-col items-start px-4 py-16">
      <TruckArt type="Bâché" moving className="w-full max-w-sm" />
      <h1 className="mt-8 text-4xl sm:text-5xl">Cette route ne mène nulle part</h1>
      <p className="mt-4 text-soft">La page n&apos;existe pas, ou le trajet n&apos;est plus ouvert à la réservation.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/search" arrow>
          Trouver un camion
        </ButtonLink>
        <ButtonLink href="/" variant="outline">
          Accueil
        </ButtonLink>
      </div>
    </main>
  );
}
