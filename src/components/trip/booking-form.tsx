"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatTnd } from "@/core/domain/money";
import { cn } from "@/lib/utils";
import { createBookingAction } from "@/server/actions";
import { ActionForm, Field } from "../ui/form";

interface BookingFormProps {
  readonly tripId: string;
  readonly price: number;
  readonly capacity: number;
}

const SUGGESTED_OFFER_RATIO = 0.9;

export function BookingForm({ tripId, price, capacity }: BookingFormProps) {
  const router = useRouter();
  const [negotiate, setNegotiate] = useState(false);
  const choices = [
    { value: false, title: formatTnd(price), text: "Prix demandé, place réservée tout de suite" },
    { value: true, title: "Proposer un prix", text: "Le chauffeur accepte, refuse ou répond" },
  ];

  return (
    <ActionForm
      action={createBookingAction}
      values={{ tripId }}
      submit={negotiate ? "Envoyer mon offre" : `Réserver pour ${formatTnd(price)}`}
      success={negotiate ? "Offre envoyée au chauffeur." : "Place réservée. Il reste à payer."}
      arrow
      onDone={({ id }) => router.push(negotiate ? "/client/dashboard" : `/checkout/${id}`)}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Marchandise" name="cargoType" placeholder="Palettes de carrelage" required maxLength={80} />
        <Field label="Poids" name="weight" type="number" unit="kg" min={1} max={capacity} required inputMode="numeric" />
      </div>
      <Field label="Adresse d'enlèvement" name="pickupAddress" autoComplete="street-address" required maxLength={200} />
      <Field label="Adresse de livraison" name="dropoffAddress" required maxLength={200} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Prix</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {choices.map(({ value, title, text }) => (
            <label
              key={title}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-field border p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber",
                negotiate === value ? "border-amber bg-amber-soft" : "border-line-strong hover:border-soft",
              )}
            >
              <input type="radio" name="priceMode" checked={negotiate === value} onChange={() => setNegotiate(value)} className="sr-only" />
              <span className="figures text-2xl font-semibold">{title}</span>
              <span className="text-sm text-soft">{text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {negotiate && (
        <Field
          label="Votre offre"
          name="offer"
          type="number"
          unit="TND"
          min={1}
          max={price}
          step="any"
          required
          inputMode="decimal"
          defaultValue={Math.round(price * SUGGESTED_OFFER_RATIO)}
        />
      )}
    </ActionForm>
  );
}
