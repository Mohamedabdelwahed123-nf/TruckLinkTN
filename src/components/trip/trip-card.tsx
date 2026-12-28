import { Star } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime, formatWeight } from "@/lib/format";
import type { TripResult } from "@/server/queries/search";
import { DistanceMarker } from "./distance-marker";
import { TruckArt } from "./truck-art";

export function Rating({ value, trips }: Readonly<{ value: number; trips: number }>) {
  if (trips === 0) return <span>Nouveau chauffeur</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star aria-hidden className="size-3.5 fill-amber text-amber" />
      <span className="sr-only">Note :</span>
      {value.toLocaleString("fr-FR", { minimumFractionDigits: 1 })}
      <span>({trips} trajets)</span>
    </span>
  );
}

export function TripCard({ trip }: Readonly<{ trip: TripResult }>) {
  return (
    <article className="panel group relative grid gap-x-6 gap-y-4 p-5 transition-colors duration-200 hover:border-line-strong hover:bg-panel sm:grid-cols-[9rem_1fr_auto] sm:items-center">
      <ViewTransition name={`truck-${trip.id}`} share="trip" default="none">
        <div className="max-sm:hidden">
          <TruckArt type={trip.truck.truckType} className="w-36 transition-transform duration-500 ease-road group-hover:translate-x-1.5" />
        </div>
      </ViewTransition>
      <div className="min-w-0">
        <h3 className="figures text-2xl font-semibold tracking-normal">
          <Link href={`/search/${trip.id}`} className="after:absolute after:inset-0 after:rounded-panel">
            {trip.departureCity} <span className="text-amber">→</span>
            <span className="sr-only"> vers</span> {trip.arrivalCity}
          </Link>
        </h3>
        <p className="mt-1">{formatDayTime(trip.departureDate)}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">
          <span>{trip.truck.truckType}</span>
          <span>{formatWeight(trip.capacityAvailable)} libres</span>
          <span>{trip.driver.name}</span>
          <Rating value={trip.driver.rating} trips={trip.driver.totalTrips} />
        </p>
      </div>
      <div className="flex items-end justify-between gap-5 sm:justify-end">
        {trip.distanceKm && <DistanceMarker km={trip.distanceKm} />}
        <p className="text-right">
          <span className="figures block text-3xl font-semibold leading-none">{formatTnd(trip.price)}</span>
          <span className="text-xs text-soft">négociable</span>
        </p>
      </div>
    </article>
  );
}
