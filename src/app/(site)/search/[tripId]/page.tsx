import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, ViewTransition } from "react";
import { RouteMap } from "@/components/motion/route-map";
import { BookingForm } from "@/components/trip/booking-form";
import { Rating } from "@/components/trip/trip-card";
import { TruckArt } from "@/components/trip/truck-art";
import { ButtonLink } from "@/components/ui/button";
import { estimateTrip } from "@/core/domain/geo";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime, formatDuration, formatFullDay, formatNumber, formatWeight } from "@/lib/format";
import { getTrip } from "@/server/queries/search";
import { getCurrentUser } from "@/server/session";

const loadTrip = cache(getTrip);

export async function generateMetadata({ params }: PageProps<"/search/[tripId]">): Promise<Metadata> {
  const trip = await loadTrip((await params).tripId);
  return { title: trip ? `${trip.departureCity} → ${trip.arrivalCity}` : "Trajet indisponible" };
}

export default async function TripPage({ params }: PageProps<"/search/[tripId]">) {
  const { tripId } = await params;
  const [trip, user] = await Promise.all([loadTrip(tripId), getCurrentUser()]);
  if (!trip) notFound();

  const estimate = estimateTrip(trip.departureCity, trip.arrivalCity);
  const facts = [
    ["Départ", formatDayTime(trip.departureDate)],
    ["Route", estimate ? `${formatNumber(estimate.distanceKm)} km, environ ${formatDuration(estimate.durationHours * 60)}` : "Selon l'itinéraire"],
    ["Place libre", formatWeight(trip.capacityAvailable)],
    ["Camion", `${trip.truck.brand} ${trip.truck.model} (${trip.truck.year})`],
    ["Prix conseillé", trip.recommendedMaxPrice ? `jusqu'à ${formatTnd(trip.recommendedMaxPrice)}` : "Non calculé"],
  ] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="figures text-5xl font-semibold tracking-normal sm:text-7xl">
        {trip.departureCity} <span className="text-amber">→</span>
        <span className="sr-only"> vers</span> {trip.arrivalCity}
      </h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <ViewTransition name={`truck-${trip.id}`} share="trip" default="none">
            <div>
              <TruckArt type={trip.truck.truckType} moving className="w-full max-w-lg" />
            </div>
          </ViewTransition>
          <dl className="mt-8 border-t">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 border-b py-3.5">
                <dt className="text-soft">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <section className="mt-10">
            <h2 className="text-2xl">{trip.driver.name}</h2>
            <p className="mt-1 text-soft">
              Chauffeur vérifié. <Rating value={trip.driver.rating} trips={trip.driver.totalTrips} />
            </p>
            <ul className="mt-4 flex flex-col gap-3">
              {trip.reviews.map((review) => (
                <li key={review.id} className="panel p-4">
                  <p>{review.comment ?? "Sans commentaire."}</p>
                  <p className="mt-1 text-sm text-soft">
                    {review.rating}/5, {formatFullDay(review.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="min-w-0">
          <section aria-labelledby="reserver" className="panel p-5 sm:p-8">
            <h2 id="reserver" className="mb-6 text-2xl">
              Réserver une place
            </h2>
            {user?.role === "CLIENT" && <BookingForm tripId={trip.id} price={trip.price} capacity={trip.capacityAvailable} />}
            {!user && <SignInFirst returnTo={`/search/${trip.id}`} price={trip.price} />}
            {user && user.role !== "CLIENT" && <p className="text-soft">Connectez-vous avec un compte client pour réserver ce trajet.</p>}
          </section>
          <RouteMap
            routes={[{ from: trip.departureCity, to: trip.arrivalCity }]}
            label={`Itinéraire de ${trip.departureCity} à ${trip.arrivalCity}`}
            className="mx-auto mt-12 max-w-xs"
          />
        </div>
      </div>
    </div>
  );
}

function SignInFirst({ returnTo, price }: Readonly<{ returnTo: string; price: number }>) {
  const next = encodeURIComponent(returnTo);
  return (
    <>
      <p className="figures text-5xl font-semibold">{formatTnd(price)}</p>
      <p className="mt-3 text-soft">Créez un compte gratuit pour réserver à ce prix ou proposer le vôtre au chauffeur.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href={`/auth/login?next=${next}`} arrow>
          Se connecter
        </ButtonLink>
        <ButtonLink href={`/auth/register?next=${next}`} variant="outline">
          Créer un compte
        </ButtonLink>
      </div>
    </>
  );
}
