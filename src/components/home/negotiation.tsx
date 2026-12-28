"use client";

import { m } from "framer-motion";
import { formatTnd } from "@/core/domain/money";
import { cn } from "@/lib/utils";

const OFFERS = [
  { by: "Chauffeur", amount: 560, text: "Prix demandé pour Tunis → Gabès" },
  { by: "Vous", amount: 480, text: "Départ souple dans la journée." },
  { by: "Chauffeur", amount: 530, text: "Je peux descendre à 530, péage compris." },
  { by: "Vous", amount: 530, text: "D'accord." },
] as const;

const STEP_SECONDS = 0.45;

export function Negotiation() {
  return (
    <section className="border-y bg-asphalt">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:py-28">
        <div>
          <h2 className="text-4xl sm:text-5xl">Le prix se discute, comme au téléphone</h2>
          <p className="mt-5 max-w-prose text-lg text-soft">
            Acceptez le prix affiché, ou proposez le vôtre. Le chauffeur accepte, refuse ou répond avec un autre montant. Votre place est
            réservée dès que vous êtes d&apos;accord.
          </p>
        </div>
        <figure>
          <ol className="flex flex-col gap-3">
            {OFFERS.map(({ by, amount, text }, index) => {
              const mine = by === "Vous";
              const agreed = index === OFFERS.length - 1;
              return (
                <m.li
                  key={text}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.4, delay: index * STEP_SECONDS }}
                  className={cn(
                    "w-[85%] rounded-panel p-4 sm:w-3/4",
                    mine ? "self-end rounded-br-sm bg-cream text-black" : "rounded-bl-sm bg-raised",
                    agreed && "bg-amber",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="text-sm">{by}</span>
                    <span className="figures text-2xl font-semibold">{formatTnd(amount)}</span>
                  </span>
                  <span className="mt-1 block text-sm">{text}</span>
                </m.li>
              );
            })}
          </ol>
          <figcaption className="mt-4 text-sm text-soft">Exemple d&apos;échange entre un client et un chauffeur.</figcaption>
        </figure>
      </div>
    </section>
  );
}
