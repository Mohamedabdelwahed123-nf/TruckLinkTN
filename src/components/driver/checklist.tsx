import { Check, Clock } from "lucide-react";
import type { DriverSteps, StepState } from "@/core/domain/driver-file";
import { cn } from "@/lib/utils";
import { ButtonLink } from "../ui/button";

const NOTES: Readonly<Record<StepState, string>> = { todo: "À faire", waiting: "En cours chez notre équipe", done: "Fait" };

export function Checklist({ steps }: Readonly<{ steps: DriverSteps }>) {
  const rows = [
    { state: steps.documents, title: "Envoyer vos cinq documents", href: "/driver/documents", action: "Envoyer" },
    { state: steps.truck, title: "Ajouter votre camion", href: "/driver/truck/new", action: "Ajouter" },
    { state: steps.review, title: "Vérification de votre dossier" },
  ] as const;

  return (
    <section className="panel mb-10 p-5 sm:p-7">
      <h2 className="text-2xl">Avant votre premier trajet</h2>
      <ol className="mt-4">
        {rows.map((row) => (
          <li key={row.title} className="flex min-h-18 items-center gap-4 border-b py-3 last:border-b-0">
            <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full border border-line-strong", row.state === "done" && "border-good bg-good-soft text-good", row.state === "waiting" && "border-amber text-amber")}>
              {row.state === "done" && <Check className="size-4" />}
              {row.state === "waiting" && <Clock className="size-4" />}
            </span>
            <span className="min-w-0 flex-1">
              {row.title}
              <span className="block text-sm text-soft">{NOTES[row.state]}</span>
            </span>
            {row.state === "todo" && "href" in row && (
              <ButtonLink href={row.href} variant="outline">
                {row.action}
              </ButtonLink>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
