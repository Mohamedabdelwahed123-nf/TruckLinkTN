"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ActionForm, TextField } from "@/components/ui/form";
import { rejectDriverAction } from "@/server/actions";

export function RejectForm({ driverId, label }: Readonly<{ driverId: string; label: string }>) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }
  return (
    <ActionForm action={rejectDriverAction} values={{ driverId }} submit={label} success="C'est enregistré." className="basis-full gap-4" onDone={() => setOpen(false)}>
      <TextField label="Motif, visible par le chauffeur" name="note" placeholder="Attestation d'assurance expirée" required minLength={2} maxLength={300} autoFocus />
      <Button variant="quiet" onClick={() => setOpen(false)} className="self-start">
        Retour
      </Button>
    </ActionForm>
  );
}
