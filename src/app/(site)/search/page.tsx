import type { Metadata } from "next";
import { z } from "zod";
import { SearchForm } from "@/components/trip/search-form";
import { TripCard } from "@/components/trip/trip-card";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { withTunisZone } from "@/core/domain/time";
import { searchTrips } from "@/server/queries/search";

export const metadata: Metadata = { title: "Trouver un camion" };

const text = z.string().trim().max(60).optional().catch(undefined);

/** Anything unreadable in the address is ignored rather than breaking the page. */
const paramsSchema = z.object({
  from: text,
  to: text,
  truckType: text,
  date: z.iso.date().optional().catch(undefined),
  weight: z.coerce.number().positive().optional().catch(undefined),
  sort: z.enum(["date", "price", "rating"]).optional().catch(undefined),
});

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = paramsSchema.parse(await searchParams);
  const trips = await searchTrips({
    ...params,
    from: params.from || undefined,
    to: params.to || undefined,
    truckType: params.truckType || undefined,
    date: params.date ? new Date(String(withTunisZone(params.date))) : undefined,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">Trouver un camion</h1>
      <SearchForm values={{ ...params, weight: params.weight?.toString() }} className="mt-8" />
      <h2 className="mb-4 mt-10 text-xl" aria-live="polite">
        {trips.length === 0 ? "Aucun trajet trouvé" : `${trips.length} trajet${trips.length > 1 ? "s" : ""} disponible${trips.length > 1 ? "s" : ""}`}
      </h2>
      {trips.length === 0 ? (
        <Empty
          title="Aucun camion ne correspond"
          action={
            <ButtonLink href="/search" variant="outline">
              Effacer les filtres
            </ButtonLink>
          }
        >
          Essayez une autre date, une ville voisine ou un poids plus faible. De nouveaux trajets sont publiés chaque jour.
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {trips.map((trip) => (
            <li key={trip.id}>
              <TripCard trip={trip} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
