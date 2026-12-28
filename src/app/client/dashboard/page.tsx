import type { Metadata } from "next";
import { BookingCard } from "@/components/booking/booking-card";
import { PageHeader } from "@/components/shell/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import type { BookingStatus } from "@/core/domain/booking";
import { getClientBookings, type ClientBooking } from "@/server/queries/client";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Mes réservations" };

const CLOSED: readonly BookingStatus[] = ["DELIVERED", "CANCELLED", "NEGOTIATION_FAILED"];

/** Waiting for the client: a driver's counter-offer, a payment or a review. */
function needsAnswer({ status, negotiation, review }: ClientBooking): boolean {
  if (status === "PENDING_NEGOTIATION") return negotiation?.offers.at(-1)?.proposedBy === "DRIVER";
  return status === "CONFIRMED" || (status === "DELIVERED" && !review);
}

function Section({ title, bookings }: Readonly<{ title: string; bookings: readonly ClientBooking[] }>) {
  if (bookings.length === 0) return null;
  return (
    <section className="mb-12">
      <h2 className="mb-4 text-xl">{title}</h2>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {bookings.map((booking) => (
          <BookingCard key={booking.id} booking={booking} />
        ))}
      </div>
    </section>
  );
}

export default async function ClientDashboard() {
  const user = await requireUser("CLIENT", "/client/dashboard");
  const bookings = await getClientBookings(user);
  const waiting = bookings.filter(needsAnswer);
  const others = bookings.filter((booking) => !needsAnswer(booking));

  return (
    <>
      <PageHeader
        title="Mes réservations"
        action={
          <ButtonLink href="/search" arrow>
            Trouver un camion
          </ButtonLink>
        }
      >
        {waiting.length > 0 ? `${waiting.length} en attente de votre réponse.` : "Rien n'attend votre réponse."}
      </PageHeader>
      {bookings.length === 0 && (
        <Empty title="Votre première livraison commence ici">
          Cherchez un trajet entre deux villes, puis réservez au prix demandé ou proposez le vôtre.
        </Empty>
      )}
      <Section title="À vous de jouer" bookings={waiting} />
      <Section title="En cours" bookings={others.filter(({ status }) => !CLOSED.includes(status))} />
      <Section title="Historique" bookings={others.filter(({ status }) => CLOSED.includes(status))} />
    </>
  );
}
