import { Phone } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ReviewForm } from "@/components/booking/review-form";
import { RouteMap } from "@/components/motion/route-map";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { ButtonLink } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { canReview, isTrackable } from "@/core/domain/booking";
import { computeTracking, type TrackingPhase } from "@/core/domain/tracking";
import { formatDayTime, formatDuration, formatNumber } from "@/lib/format";
import { BOOKING_LABELS } from "@/lib/labels";
import { getClientBooking } from "@/server/queries/client";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Suivi" };

const startSchema = z.object({ startedAt: z.coerce.date() });

const HEADLINES: Readonly<Record<TrackingPhase, string>> = {
  WAITING: "Le camion n'est pas encore parti",
  MOVING: "Votre marchandise est en route",
  ARRIVING: "Arrivée imminente",
  DELIVERED: "Livraison terminée",
};

export default async function TrackingPage({ params }: PageProps<"/tracking/[bookingId]">) {
  const { bookingId } = await params;
  const user = await requireUser("CLIENT", `/tracking/${bookingId}`);
  const booking = await getClientBooking(user, bookingId);
  if (!booking) notFound();
  if (!isTrackable(booking.status)) redirect("/client/dashboard");

  const { trip } = booking;
  const started = startSchema.safeParse(trip.currentLocation);
  const tracking = computeTracking({
    from: trip.departureCity,
    to: trip.arrivalCity,
    status: trip.status,
    startedAt: started.success ? started.data.startedAt : null,
    now: new Date(),
  });
  const phase = tracking?.phase ?? "WAITING";
  const percent = Math.round((tracking?.progress ?? 0) * 100);
  const { name, phoneNumber } = trip.driver.user;

  const facts = [
    ["Départ", formatDayTime(started.success ? started.data.startedAt : trip.departureDate)],
    ["Distance", tracking ? `${formatNumber(tracking.distanceKm)} km` : "Inconnue"],
    ["Camion", `${trip.truck.brand} ${trip.truck.model}`],
    ["Livraison", booking.dropoffAddress],
  ] as const;

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      {phase !== "DELIVERED" && <AutoRefresh />}
      <RouteMap
        routes={[{ from: trip.departureCity, to: trip.arrivalCity, progress: tracking?.progress ?? 0 }]}
        label={`Camion à ${percent} % du trajet entre ${trip.departureCity} et ${trip.arrivalCity}`}
        className="mx-auto max-w-sm self-start max-lg:order-2 lg:max-w-md"
      />
      <div className="min-w-0">
        <Pill label={BOOKING_LABELS[booking.status]} />
        <h1 className="mt-4 text-4xl sm:text-5xl">{HEADLINES[phase]}</h1>
        <p className="figures mt-4 text-3xl font-semibold">
          {trip.departureCity} <span className="text-amber">→</span> {trip.arrivalCity}
        </p>

        <div className="mt-8">
          <div role="progressbar" aria-label="Avancement du trajet" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-raised">
            <div className="h-full origin-left bg-amber transition-transform duration-700 ease-road" style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
          <p className="mt-3 flex justify-between gap-4 text-sm text-soft">
            <span>{percent} % du trajet</span>
            {phase === "MOVING" && tracking?.etaMinutes != null && <span>Arrivée dans environ {formatDuration(tracking.etaMinutes)}</span>}
          </p>
          {(phase === "MOVING" || phase === "ARRIVING") && (
            <p className="mt-1 text-sm text-soft">Position estimée d&apos;après l&apos;heure de départ, sans GPS.</p>
          )}
        </div>

        <dl className="mt-8 border-t">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 border-b py-3.5">
              <dt className="text-soft">{label}</dt>
              <dd className="min-w-0 text-right wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          {phoneNumber && (
            <a href={`tel:${phoneNumber}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-cream px-5 text-sm font-medium text-black transition-colors hover:bg-white">
              <Phone aria-hidden className="size-4" />
              Appeler {name ?? "le chauffeur"}
            </a>
          )}
          <ButtonLink href="/client/dashboard" variant="outline">
            Mes réservations
          </ButtonLink>
        </div>

        {canReview(booking.status) && !booking.review && (
          <section className="panel mt-10 p-5 sm:p-7">
            <h2 className="mb-4 text-xl">Comment s&apos;est passée la livraison ?</h2>
            <ReviewForm bookingId={booking.id} driver={name ?? "le chauffeur"} />
          </section>
        )}
      </div>
    </div>
  );
}
