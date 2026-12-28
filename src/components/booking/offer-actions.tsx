"use client";

import { useState } from "react";
import { formatTnd } from "@/core/domain/money";
import { answerOfferAction } from "@/server/actions";
import { ActionButton } from "../ui/action-button";
import { Button } from "../ui/button";
import { ActionForm, Field } from "../ui/form";

export function OfferActions({ bookingId, amount }: Readonly<{ bookingId: string; amount: number }>) {
  const [countering, setCountering] = useState(false);

  if (countering) {
    return (
      <ActionForm
        action={answerOfferAction}
        values={{ bookingId, action: "COUNTER" }}
        submit="Envoyer"
        success="Contre-offre envoyée."
        onDone={() => setCountering(false)}
        className="gap-4"
      >
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field label="Votre prix" name="amount" type="number" unit="TND" min={1} step="any" inputMode="decimal" required autoFocus />
          <Field label="Message (facultatif)" name="message" maxLength={500} />
        </div>
        <Button variant="quiet" onClick={() => setCountering(false)} className="self-start">
          Retour
        </Button>
      </ActionForm>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      <ActionButton variant="primary" action={answerOfferAction} values={{ bookingId, action: "ACCEPT" }} success="Accord conclu.">
        Accepter {formatTnd(amount)}
      </ActionButton>
      <Button variant="outline" onClick={() => setCountering(true)}>
        Proposer un autre prix
      </Button>
      <ActionButton
        variant="danger"
        action={answerOfferAction}
        values={{ bookingId, action: "REJECT" }}
        success="Offre refusée."
        confirm={{ title: "Refuser cette offre ?", text: "La négociation sera terminée pour cette réservation.", yes: "Refuser l'offre" }}
      >
        Refuser
      </ActionButton>
    </div>
  );
}
