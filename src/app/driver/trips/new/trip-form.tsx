"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RouteMap } from "@/components/motion/route-map";
import { ActionForm, Field, SelectField } from "@/components/ui/form";
import { CITY_NAMES, estimateTrip } from "@/core/domain/geo";
import { formatTnd, splitPayment } from "@/core/domain/money";
import { tunisToday } from "@/core/domain/time";
import { PricingService } from "@/core/services/pricing.service";
import { formatDuration, formatNumber } from "@/lib/format";
import { publishTripAction } from "@/server/actions";
import type { DriverTruck } from "@/server/queries/driver";

const pricing = new PricingService();
const KG_PER_TONNE = 1000;

export function TripForm({ trucks }: Readonly<{ trucks: readonly DriverTruck[] }>) {
  const router = useRouter();
  const [draft, setDraft] = useState({ truckId: trucks[0].id, from: "", to: "", weight: "", price: "" });
  const truck = trucks.find(({ id }) => id === draft.truckId) ?? trucks[0];
  const maxWeight = (truck.payloadMax ?? 0) * KG_PER_TONNE;
  const estimate = draft.from && draft.to && draft.from !== draft.to ? estimateTrip(draft.from, draft.to) : null;
  const weight = Number(draft.weight) || maxWeight;
  const advised = estimate && pricing.calculateRecommendedMaxPrice({ departureCity: draft.from, arrivalCity: draft.to, weight });
  const price = Number(draft.price);

  const bind = (key: keyof typeof draft) => ({
    value: draft[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setDraft((previous) => ({ ...previous, [key]: value }));
    },
  });

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <ActionForm action={publishTripAction} submit="Publier le trajet" success="Trajet publié." arrow className="panel p-5 sm:p-7" onDone={() => router.push("/driver/trips")}>
        <SelectField
          label="Camion"
          name="truckId"
          options={trucks.map(({ id, brand, model, payloadMax }) => ({ value: id, label: `${brand} ${model}, ${formatNumber(payloadMax ?? 0)} t` }))}
          {...bind("truckId")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Ville de départ" name="departureCity" placeholder="Choisir" options={CITY_NAMES} required {...bind("from")} />
          <SelectField label="Ville d'arrivée" name="arrivalCity" placeholder="Choisir" options={CITY_NAMES} required {...bind("to")} />
        </div>
        <Field label="Date et heure de départ" name="departureDate" type="datetime-local" min={`${tunisToday()}T00:00`} required />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Place libre" name="capacityAvailable" type="number" unit="kg" min={1} max={maxWeight} inputMode="numeric" required hint={`Maximum ${formatNumber(maxWeight)} kg`} {...bind("weight")} />
          <Field
            label="Votre prix"
            name="driverProposedPrice"
            type="number"
            unit="TND"
            min={1}
            step="any"
            inputMode="decimal"
            required
            hint={price > 0 ? `Vous recevrez ${formatTnd(splitPayment(price).driverNet)}` : "Commission déduite ensuite"}
            {...bind("price")}
          />
        </div>
      </ActionForm>

      <aside aria-label="Aperçu du trajet">
        <RouteMap routes={estimate ? [{ from: draft.from, to: draft.to }] : []} label="Aperçu de l'itinéraire" className="mx-auto max-w-60" />
        {estimate && advised ? (
          <dl className="mt-6 border-t">
            <div className="flex justify-between border-b py-3">
              <dt className="text-soft">Route</dt>
              <dd>
                {formatNumber(estimate.distanceKm)} km, {formatDuration(estimate.durationHours * 60)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b py-3">
              <dt className="text-soft">Prix conseillé, maximum</dt>
              <dd className="figures text-3xl font-semibold text-amber">{formatTnd(advised)}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-6 text-center text-sm text-soft">Choisissez deux villes pour voir la distance et un prix conseillé.</p>
        )}
      </aside>
    </div>
  );
}
