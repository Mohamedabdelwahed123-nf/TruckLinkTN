import { Phone } from "lucide-react";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime, formatWeight } from "@/lib/format";
import { BOOKING_LABELS, PAYMENT_METHOD_LABELS, TRIP_LABELS } from "@/lib/labels";
import { cancelBookingAction, cancelTripAction, completeTripAction, startTripAction } from "@/server/actions";
import type { DriverTrip } from "@/server/queries/driver";
import { ActionButton } from "../ui/action-button";
import { Pill } from "../ui/pill";

function Cargo({ booking }: Readonly<{ booking: DriverTrip["bookings"][number] }>) {
  const phone = booking.client.phoneNumber;
  return (
    <li className="border-t py-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <p className="min-w-0">
          {booking.cargoType}, {formatWeight(booking.weight)}
          <span className="block text-sm text-soft">
            {booking.client.name}
            {booking.payment && `, ${PAYMENT_METHOD_LABELS[booking.payment.paymentMethod].toLowerCase()}`}
          </span>
        </p>
        <div className="flex items-center gap-3">
          {booking.agreedPrice !== null && <span className="figures text-xl font-semibold">{formatTnd(booking.agreedPrice)}</span>}
          <Pill label={BOOKING_LABELS[booking.status]} />
        </div>
      </div>
      {phone && (
        <div className="mt-2 text-sm text-soft">
          <p className="wrap-anywhere">
            {booking.pickupAddress} → {booking.dropoffAddress}
          </p>
          <a href={`tel:${phone}`} className="inline-flex min-h-11 items-center gap-2 text-cream">
            <Phone aria-hidden className="size-4" />
            {phone}
          </a>
        </div>
      )}
      {(booking.status === "CONFIRMED" || booking.status === "PAID") && (
        <ActionButton
          variant="quiet"
          action={cancelBookingAction}
          values={{ bookingId: booking.id }}
          success="Réservation annulée."
          confirm={{ title: "Annuler cette réservation ?", text: `${booking.client.name ?? "Le client"} perd sa place et n'aura rien à payer.`, yes: "Annuler la réservation" }}
        >
          Annuler cette réservation
        </ActionButton>
      )}
    </li>
  );
}

function TripActions({ trip }: Readonly<{ trip: DriverTrip }>) {
  const paid = trip.bookings.some(({ status }) => status === "PAID");
  if (trip.status === "IN_PROGRESS") {
    return (
      <ActionButton
        variant="primary"
        action={completeTripAction}
        values={{ tripId: trip.id }}
        success="Trajet terminé."
        confirm={{ title: "Toutes les marchandises sont livrées ?", text: "Les réservations passent en livrées et les paiements en espèces sont comptés comme reçus.", yes: "Terminer le trajet" }}
      >
        Terminer le trajet
      </ActionButton>
    );
  }
  if (trip.status !== "AVAILABLE" && trip.status !== "FULL") return null;
  return (
    <>
      {!paid && <p className="basis-full text-sm text-soft">Vous pourrez partir dès qu&apos;une réservation sera payée.</p>}
      {paid && (
        <ActionButton
          variant="primary"
          action={startTripAction}
          values={{ tripId: trip.id }}
          success="Bonne route !"
          confirm={{ title: "Partir maintenant ?", text: "Les clients qui ont payé pourront suivre le camion. Les réservations non payées sont annulées.", yes: "Partir" }}
        >
          Partir
        </ActionButton>
      )}
      <ActionButton
        variant="danger"
        action={cancelTripAction}
        values={{ tripId: trip.id }}
        success="Trajet annulé."
        confirm={{ title: "Annuler ce trajet ?", text: "Il disparaît de la recherche, toutes ses réservations sont annulées et les clients qui ont payé sont remboursés.", yes: "Annuler le trajet" }}
      >
        Annuler le trajet
      </ActionButton>
    </>
  );
}

export function DriverTripCard({ trip }: Readonly<{ trip: DriverTrip }>) {
  return (
    <article className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="figures text-3xl font-semibold tracking-normal">
            {trip.departureCity} <span className="text-amber">→</span> {trip.arrivalCity}
          </h3>
          <p className="mt-1 text-soft">
            {formatDayTime(trip.departureDate)}, {trip.truck.brand} {trip.truck.model}
          </p>
        </div>
        <Pill label={TRIP_LABELS[trip.status]} />
      </div>
      <p className="my-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span>Prix demandé : {formatTnd(trip.driverProposedPrice)}</span>
        <span>{formatWeight(trip.capacityAvailable)} encore libres</span>
      </p>
      <ul>
        {trip.bookings.map((booking) => (
          <Cargo key={booking.id} booking={booking} />
        ))}
      </ul>
      <div className="flex flex-wrap gap-3 border-t pt-4 empty:hidden">
        <TripActions trip={trip} />
      </div>
    </article>
  );
}
