import { Search } from "lucide-react";
import Form from "next/form";
import { CITY_NAMES } from "@/core/domain/geo";
import { tunisToday } from "@/core/domain/time";
import { TRUCK_TYPES } from "@/core/domain/truck";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

export interface SearchValues {
  readonly from?: string;
  readonly to?: string;
  readonly date?: string;
  readonly weight?: string;
  readonly truckType?: string;
  readonly sort?: string;
}

const SORTS = [
  { value: "date", label: "Départ le plus proche" },
  { value: "price", label: "Prix le plus bas" },
  { value: "rating", label: "Mieux notés" },
] as const;

function Labelled({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function CitySelect({ name, value }: Readonly<{ name: string; value?: string }>) {
  return (
    <select name={name} defaultValue={value ?? ""} className="field font-normal">
      <option value="">Toutes les villes</option>
      {CITY_NAMES.map((city) => (
        <option key={city}>{city}</option>
      ))}
    </select>
  );
}

/** Filters live in the address, so a search can be shared or reopened. */
export function SearchForm({ values = {}, compact, className }: Readonly<{ values?: SearchValues; compact?: boolean; className?: string }>) {
  return (
    <Form action="/search" key={JSON.stringify(values)} className={cn("panel grid gap-4 bg-asphalt/90 p-4 sm:grid-cols-2 sm:p-5", compact ? "lg:grid-cols-[1fr_1fr_1fr_auto]" : "lg:grid-cols-3", className)}>
      <Labelled label="Départ">
        <CitySelect name="from" value={values.from} />
      </Labelled>
      <Labelled label="Arrivée">
        <CitySelect name="to" value={values.to} />
      </Labelled>
      <Labelled label="Date">
        <input type="date" name="date" min={tunisToday()} defaultValue={values.date} className="field font-normal" />
      </Labelled>
      {!compact && (
        <>
          <Labelled label="Poids à transporter (kg)">
            <input type="number" name="weight" min={1} max={40000} placeholder="Par exemple 2 500" defaultValue={values.weight} className="field font-normal" />
          </Labelled>
          <Labelled label="Type de camion">
            <select name="truckType" defaultValue={values.truckType ?? ""} className="field font-normal">
              <option value="">Tous les types</option>
              {TRUCK_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Labelled>
          <Labelled label="Trier par">
            <select name="sort" defaultValue={values.sort ?? "date"} className="field font-normal">
              {SORTS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Labelled>
        </>
      )}
      <Button type="submit" className="min-h-12 self-end px-7 max-sm:w-full">
        <Search aria-hidden className="size-4" />
        Chercher
      </Button>
    </Form>
  );
}
