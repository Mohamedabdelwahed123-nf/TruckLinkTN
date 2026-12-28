import Link from "next/link";
import { formatTnd } from "@/core/domain/money";
import { formatDay, formatTime } from "@/lib/format";
import type { TripResult } from "@/server/queries/search";
import { RouteMap } from "../motion/route-map";
import { ButtonLink } from "../ui/button";

const LISTED = 7;

export function Departures({ trips }: Readonly<{ trips: readonly TripResult[] }>) {
  const label = `Carte de la Tunisie avec ${trips.length} trajets ouverts à la réservation`;
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-32">
      <RouteMap routes={trips.map((trip) => ({ from: trip.departureCity, to: trip.arrivalCity }))} label={label} className="mx-auto max-w-md max-lg:order-2" />
      <div className="min-w-0">
        <h2 className="text-4xl sm:text-5xl">Les prochains départs</h2>
        <p className="mt-4 max-w-prose text-soft">
          Chaque lumière sur la carte suit un trajet publié par un chauffeur vérifié, avec de la place encore libre.
        </p>
        {trips.length === 0 ? (
          <p className="mt-8 border-t pt-6">Aucun départ publié pour le moment. Revenez un peu plus tard.</p>
        ) : (
          <ul className="mt-8 border-t">
            {trips.slice(0, LISTED).map((trip) => (
              <li key={trip.id} className="border-b">
                <Link
                  href={`/search/${trip.id}`}
                  className="group grid min-h-16 grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-3 transition-colors hover:text-amber"
                >
                  <span className="text-sm text-soft">
                    {formatDay(trip.departureDate)}
                    <span className="block">{formatTime(trip.departureDate)}</span>
                  </span>
                  <span className="figures text-xl font-semibold transition-transform duration-300 ease-road group-hover:translate-x-1.5 sm:text-2xl">
                    {trip.departureCity} → {trip.arrivalCity}
                  </span>
                  <span className="figures text-xl font-semibold sm:text-2xl">{formatTnd(trip.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ButtonLink href="/search" arrow className="mt-8">
          Voir tous les départs
        </ButtonLink>
      </div>
    </section>
  );
}
