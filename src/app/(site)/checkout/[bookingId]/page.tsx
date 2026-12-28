import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TruckArt } from "@/components/trip/truck-art";
import { canPay, isTrackable } from "@/core/domain/booking";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime, formatWeight } from "@/lib/format";
import { getClientBooking } from "@/server/queries/client";
import { requireUser } from "@/server/session";
import { PaymentForm } from "./payment-form";

export const metadata: Metadata = { title: "Paiement" };

export default async function CheckoutPage({ params }: PageProps<"/checkout/[bookingId]">) {
  const { bookingId } = await params;
  const user = await requireUser("CLIENT", `/checkout/${bookingId}`);
  const booking = await getClientBooking(user, bookingId);
  if (!booking) notFound();
  if (isTrackable(booking.status)) redirect(`/tracking/${booking.id}`);
  if (!canPay(booking.status) || booking.agreedPrice === null) redirect("/client/dashboard");

  const { trip } = booking;
  const facts = [
    ["Chauffeur", trip.driver.user.name ?? "Chauffeur"],
    ["Départ", formatDayTime(trip.departureDate)],
    ["Marchandise", `${booking.cargoType}, ${formatWeight(booking.weight)}`],
    ["Enlèvement", booking.pickupAddress],
    ["Livraison", booking.dropoffAddress],
  ] as const;

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-2 lg:gap-16">
      <section className="min-w-0">
        <h1 className="text-4xl">Payer votre place</h1>
        <p className="figures mt-6 text-3xl font-semibold">
          {trip.departureCity} <span className="text-amber">→</span> {trip.arrivalCity}
        </p>
        <TruckArt type={trip.truck.truckType} className="mt-4 w-56" />
        <dl className="mt-6 border-t">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 border-b py-3.5">
              <dt className="text-soft">{label}</dt>
              <dd className="min-w-0 text-right wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="panel self-start p-5 sm:p-8">
        <h2 className="text-sm text-soft">Total à payer</h2>
        <p className="figures mb-6 text-6xl font-semibold">{formatTnd(booking.agreedPrice)}</p>
        <PaymentForm bookingId={booking.id} />
      </section>
    </div>
  );
}
