"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { reviewBookingAction } from "@/server/actions";
import { cn } from "@/lib/utils";
import { ActionForm, TextField } from "../ui/form";

const RATINGS = [1, 2, 3, 4, 5] as const;

export function ReviewForm({ bookingId, driver }: Readonly<{ bookingId: string; driver: string }>) {
  const [rating, setRating] = useState(0);
  return (
    <ActionForm action={reviewBookingAction} values={{ bookingId }} submit="Publier mon avis" success="Merci pour votre avis." className="gap-4">
      <fieldset>
        <legend className="text-sm font-medium">Votre note pour {driver}</legend>
        <div className="-ml-2 flex">
          {RATINGS.map((value) => (
            <label key={value} className="grid size-11 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-amber">
              <input type="radio" name="rating" value={value} required checked={rating === value} onChange={() => setRating(value)} className="sr-only" />
              <Star aria-hidden className={cn("size-6 transition-colors", value <= rating ? "fill-amber text-amber" : "text-soft")} />
              <span className="sr-only">
                {value} sur {RATINGS.length}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField label="Commentaire (facultatif)" name="comment" maxLength={500} rows={2} />
    </ActionForm>
  );
}
