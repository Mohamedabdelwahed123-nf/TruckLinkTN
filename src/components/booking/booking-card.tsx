import { canCancel, canReview, isTrackable, type BookingStatus } from "@/core/domain/booking";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime, formatWeight } from "@/lib/format";
import { BOOKING_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { cancelBookingAction } from "@/server/actions";
import type { ClientBooking } from "@/server/queries/client";
import { TruckArt } from "../trip/truck-art";
import { ActionButton } from "../ui/action-button";
import { ButtonLink } from "../ui/button";
import { Pill } from "../ui/pill";
import { OfferActions } from "./offer-actions";
import { OfferThread } from "./offer-thread";
import { ReviewForm } from "./review-form";

const STAGES: readonly { readonly label: string; readonly from: readonly BookingStatus[] }[] = [
  { label: "Accord", from: ["CONFIRMED", "PAID", "IN_TRANSIT", "DELIVERED"] },
  { label: "Paiement", from: ["PAID", "IN_TRANSIT", "DELIVERED"] },
  { label: "En route", from: ["IN_TRANSIT", "DELIVERED"] },
  { label: "Livrée", from: ["DELIVERED"] },
];

function Progress({ status }: Readonly<{ status: BookingStatus }>) {
  return (
    <ol className="grid grid-cols-4 gap-1.5 text-xs text-soft" aria-label="Avancement">
      {STAGES.map(({ label, from }) => {
        const done = from.includes(status);
        return (
          <li key={label} className={cn("border-t-2 pt-1.5", done ? "border-amber text-cream" : "border-line-strong")}>
            {label}
            <span className="sr-only">{done ? " : fait" : " : à venir"}</span>
          </li>
        );
      })}
    </ol>
  );
}

function NextStep({ booking }: Readonly<{ booking: ClientBooking }>) {
  const { id, status, trip, negotiation, review } = booking;
  const driver = trip.driver.user.name ?? "le chauffeur";
  const lastOffer = negotiation?.offers.at(-1);

  if (status === "PENDING_NEGOTIATION" && lastOffer) {
    return (
      <div className="flex flex-col gap-4">
        <OfferThread offers={negotiation?.offers ?? []} viewer="CLIENT" other={driver} />
        {lastOffer.proposedBy === "DRIVER" ? (
          <OfferActions bookingId={id} amount={lastOffer.amount} />
        ) : (
          <p className="text-sm text-soft">Votre offre est chez {driver}. Sa réponse s&apos;affichera ici.</p>
        )}
      </div>
    );
  }
  if (status === "CONFIRMED") {
    return (
      <ButtonLink href={`/checkout/${id}`} arrow className="self-start">
        Payer {formatTnd(booking.agreedPrice ?? 0)}
      </ButtonLink>
    );
  }
  if (canReview(status) && !review) return <ReviewForm bookingId={id} driver={driver} />;
  return null;
}

export function BookingCard({ booking }: Readonly<{ booking: ClientBooking }>) {
  const { id, status, trip } = booking;
  const price = booking.agreedPrice ?? booking.negotiation?.offers.at(-1)?.amount ?? booking.requestedPrice ?? trip.driverProposedPrice;
  const open = !["CANCELLED", "NEGOTIATION_FAILED"].includes(status);
  // While a driver's offer waits for an answer, refusing it is how the client backs out.
  const answering = status === "PENDING_NEGOTIATION" && booking.negotiation?.offers.at(-1)?.proposedBy === "DRIVER";
  const cancellable = canCancel(status) && !answering;

  return (
    <article className="panel flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Pill label={BOOKING_LABELS[status]} />
          <h3 className="figures mt-3 text-3xl font-semibold tracking-normal">
            {trip.departureCity} <span className="text-amber">→</span> {trip.arrivalCity}
          </h3>
          <p className="mt-1 text-soft">
            {formatDayTime(trip.departureDate)}, {booking.cargoType}, {formatWeight(booking.weight)}
          </p>
        </div>
        <div className="text-right">
          <p className="figures whitespace-nowrap text-3xl font-semibold">{formatTnd(price)}</p>
          <TruckArt type={trip.truck.truckType} moving={status === "IN_TRANSIT"} className="ml-auto mt-2 w-28 max-sm:hidden" />
        </div>
      </div>
      {open && <Progress status={status} />}
      <NextStep booking={booking} />
      {(isTrackable(status) || cancellable) && (
        <div className="flex flex-wrap gap-3">
          {isTrackable(status) && (
            <ButtonLink href={`/tracking/${id}`} variant="outline">
              {status === "DELIVERED" ? "Voir le trajet" : "Suivre le camion"}
            </ButtonLink>
          )}
          {cancellable && (
            <ActionButton
              variant="quiet"
              action={cancelBookingAction}
              values={{ bookingId: id }}
              success="Réservation annulée."
              confirm={{ title: "Annuler cette réservation ?", text: status === "PAID" ? "Votre place sera rendue au chauffeur et votre paiement annulé en totalité." : "Votre place sera rendue au chauffeur. Rien ne vous sera facturé.", yes: "Annuler la réservation" }}
            >
              Annuler
            </ActionButton>
          )}
        </div>
      )}
    </article>
  );
}
