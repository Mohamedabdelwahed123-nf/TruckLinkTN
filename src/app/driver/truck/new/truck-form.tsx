"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TruckArt } from "@/components/trip/truck-art";
import { ActionForm, Field, SelectField } from "@/components/ui/form";
import { TRUCK_TYPES } from "@/core/domain/truck";
import { saveTruckAction } from "@/server/actions";
import type { DriverTruck } from "@/server/queries/driver";

export function TruckForm({ truck }: Readonly<{ truck?: DriverTruck }>) {
  const router = useRouter();
  const [type, setType] = useState<string>(truck?.truckType ?? TRUCK_TYPES[0]);
  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <ActionForm
        action={saveTruckAction}
        values={truck ? { id: truck.id } : undefined}
        submit="Enregistrer"
        success="Camion enregistré."
        arrow
        className="panel p-5 sm:p-7"
        onDone={() => router.push("/driver/truck")}
      >
        <SelectField label="Type" name="truckType" options={TRUCK_TYPES} value={type} onChange={(event) => setType(event.target.value)} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Marque" name="brand" defaultValue={truck?.brand ?? ""} placeholder="Scania" required maxLength={40} />
          <Field label="Modèle" name="model" defaultValue={truck?.model ?? ""} placeholder="R 450" required maxLength={40} />
          <Field label="Année" name="year" type="number" min={1980} defaultValue={truck?.year ?? ""} required inputMode="numeric" />
          <Field label="Charge utile" name="payloadMax" type="number" unit="t" min={0.5} max={40} step={0.1} defaultValue={truck?.payloadMax ?? ""} required inputMode="decimal" />
        </div>
        <Field label="Numéro de série (VIN)" name="vin" defaultValue={truck?.vin ?? ""} hint="Il figure sur la carte grise. Le changer, comme le type ou la charge utile, demande une nouvelle vérification." required minLength={5} maxLength={40} />
      </ActionForm>
      <TruckArt type={type} moving className="w-full max-lg:hidden" />
    </div>
  );
}
