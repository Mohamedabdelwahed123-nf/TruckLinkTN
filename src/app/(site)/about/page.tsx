import type { Metadata } from "next";
import { FloatingShapes } from "@/components/motion/floating-shapes";
import { ButtonLink } from "@/components/ui/button";
import { COMMISSION_RATE } from "@/core/domain/money";

export const metadata: Metadata = { title: "Comment ça marche" };

const CLIENT_STEPS = [
  ["Cherchez un trajet", "Indiquez vos villes, votre date et le poids à transporter. Seuls les trajets avec assez de place s'affichent."],
  ["Acceptez ou négociez", "Réservez au prix demandé, ou proposez le vôtre. Vous êtes engagé seulement quand les deux sont d'accord."],
  ["Payez", "En ligne, ou en espèces à la livraison. Le prix convenu est le prix final."],
  ["Suivez et notez", "La carte estime la position du camion pendant le trajet. À l'arrivée, vous notez le chauffeur."],
] as const;

const DRIVER_STEPS = [
  ["Envoyez vos documents", "Carte d'identité, permis, carte grise et assurance. Notre équipe les vérifie un par un."],
  ["Publiez vos trajets", "Choisissez le camion, la date, la place libre et votre prix. Un prix conseillé vous aide à vous situer."],
  ["Répondez aux offres", "Acceptez, refusez ou contre-proposez. Vous partez dès qu'une réservation est payée."],
  ["Soyez payé", `TruckGo garde ${COMMISSION_RATE * 100} % du prix convenu. Le reste est pour vous.`],
] as const;

function Steps({ title, steps }: Readonly<{ title: string; steps: readonly (readonly [string, string])[] }>) {
  return (
    <section>
      <h2 className="text-3xl">{title}</h2>
      <ol className="mt-6 border-t">
        {steps.map(([name, text], index) => (
          <li key={name} className="grid grid-cols-[3rem_1fr] border-b py-6">
            <span aria-hidden className="figures text-3xl font-semibold text-amber">
              {index + 1}
            </span>
            <div>
              <h3 className="text-xl">{name}</h3>
              <p className="mt-2 text-soft">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b">
        <FloatingShapes className="-z-10" />
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-8 lg:py-32">
          <h1 className="max-w-4xl text-5xl sm:text-7xl">Une place dans un camion, en quelques minutes</h1>
          <p className="mt-6 max-w-prose text-lg text-soft">
            TruckGo met en relation ceux qui ont une marchandise à envoyer et les chauffeurs qui font déjà la route.
          </p>
          <ButtonLink href="/search" arrow className="mt-8">
            Trouver un camion
          </ButtonLink>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-16 px-4 py-20 sm:px-8 lg:grid-cols-2">
        <Steps title="Vous envoyez" steps={CLIENT_STEPS} />
        <Steps title="Vous conduisez" steps={DRIVER_STEPS} />
      </div>
    </>
  );
}
