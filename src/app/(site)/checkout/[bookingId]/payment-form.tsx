"use client";

import { Banknote, CreditCard } from "lucide-react";
import { useRouter } from "next/navigation";
import { ActionForm } from "@/components/ui/form";
import { payBookingAction } from "@/server/actions";

const METHODS = [
  { value: "ONLINE", icon: CreditCard, title: "En ligne", text: "Paiement simulé : aucune carte n'est demandée" },
  { value: "CASH", icon: Banknote, title: "En espèces", text: "À remettre au chauffeur à la livraison" },
] as const;

export function PaymentForm({ bookingId }: Readonly<{ bookingId: string }>) {
  const router = useRouter();
  return (
    <ActionForm action={payBookingAction} values={{ bookingId }} submit="Confirmer" success="C'est réglé. Votre départ est prévu." arrow onDone={() => router.push(`/tracking/${bookingId}`)}>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">Moyen de paiement</legend>
        {METHODS.map(({ value, icon: Icon, title, text }, index) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-4 rounded-field border border-line-strong p-4 transition-colors hover:border-soft has-checked:border-amber has-checked:bg-amber-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber"
          >
            <input type="radio" name="method" value={value} defaultChecked={index === 0} className="sr-only" />
            <Icon aria-hidden className="size-6 shrink-0" />
            <span>
              <span className="block font-medium">{title}</span>
              <span className="text-sm text-soft">{text}</span>
            </span>
          </label>
        ))}
      </fieldset>
    </ActionForm>
  );
}
