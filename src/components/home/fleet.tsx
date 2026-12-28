import Link from "next/link";
import { TRUCK_TYPES, type TruckType } from "@/core/domain/truck";
import { TruckArt } from "../trip/truck-art";

const USES: Readonly<Record<TruckType, string>> = {
  Frigorifique: "Produits frais, laitiers et surgelés",
  Bâché: "Palettes, textile et électroménager",
  Plateau: "Matériaux, acier et machines",
  Citerne: "Huile, eau et autres liquides",
};

export function Fleet() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8 lg:py-28">
      <h2 className="text-4xl sm:text-5xl">Le bon camion pour la bonne charge</h2>
      <ul className="mt-10 grid border-t sm:grid-cols-2">
        {TRUCK_TYPES.map((type) => (
          <li key={type} className="border-b sm:odd:border-r">
            <Link href={`/search?truckType=${encodeURIComponent(type)}`} className="group block overflow-hidden p-6 transition-colors hover:bg-asphalt sm:p-8">
              <TruckArt type={type} moving className="w-full max-w-sm transition-transform duration-700 ease-road group-hover:translate-x-4" />
              <h3 className="mt-6 text-2xl">{type}</h3>
              <p className="mt-1 text-soft">{USES[type]}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
