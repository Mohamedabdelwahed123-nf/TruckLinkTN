import type { Metadata } from "next";
import { OfferActions } from "@/components/booking/offer-actions";
import { OfferThread } from "@/components/booking/offer-thread";
import { Checklist } from "@/components/driver/checklist";
import { DriverTripCard } from "@/components/driver/driver-trip-card";
import { PageHeader } from "@/components/shell/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Stat, Stats } from "@/components/ui/stat";
import { driverSteps } from "@/core/domain/driver-file";
import { summarisePayments } from "@/core/domain/finance";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime, formatNumber, formatWeight } from "@/lib/format";
import { DOCUMENT_LABELS } from "@/lib/labels";
import { getDriverFile, getDriverNegotiations, getDriverPayments, getDriverTrips, type DriverNegotiation } from "@/server/queries/driver";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Accueil chauffeur" };

const TRIPS_SHOWN = 4;

function NegotiationCard({ item }: Readonly<{ item: DriverNegotiation }>) {
  const offers = item.negotiation?.offers ?? [];
  const last = offers.at(-1);
  const client = item.client.name ?? "Client";
  return (
    <article className="panel flex flex-col gap-4 p-5 sm:p-6">
      <div>
        <h3 className="figures text-2xl font-semibold tracking-normal">
          {item.trip.departureCity} <span className="text-amber">→</span> {item.trip.arrivalCity}
        </h3>
        <p className="mt-1 text-sm text-soft">
          {formatDayTime(item.trip.departureDate)}, {item.cargoType}, {formatWeight(item.weight)}. Vous demandez {formatTnd(item.trip.driverProposedPrice)}.
        </p>
      </div>
      <OfferThread offers={offers} viewer="DRIVER" other={client} />
      {last?.proposedBy === "CLIENT" ? (
        <OfferActions bookingId={item.id} amount={last.amount} />
      ) : (
        <p className="text-sm text-soft">Votre offre est chez {client}.</p>
      )}
    </article>
  );
}

export default async function DriverDashboard() {
  const user = await requireUser("DRIVER", "/driver/dashboard");
  const [file, trips, negotiations, payments] = await Promise.all([
    getDriverFile(user),
    getDriverTrips(user),
    getDriverNegotiations(user),
    getDriverPayments(user),
  ]);
  const money = summarisePayments(payments);
  const active = trips.filter(({ status }) => status === "IN_PROGRESS" || status === "AVAILABLE" || status === "FULL");
  // On the road first, then trips with cargo, then the nearest departure.
  const rank = (trip: (typeof trips)[number]) => (trip.status === "IN_PROGRESS" ? 0 : trip.bookings.length > 0 ? 1 : 2);
  const upcoming = active.toSorted((a, b) => rank(a) - rank(b) || a.departureDate.getTime() - b.departureDate.getTime());
  const steps = driverSteps({ ...file, trucks: file.trucks.length, documentsNeeded: Object.keys(DOCUMENT_LABELS).length });

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.name.split(" ")[0]}`}
        action={
          file.isVerified && (
            <ButtonLink href="/driver/trips/new" arrow>
              Publier un trajet
            </ButtonLink>
          )
        }
      >
        {file.isVerified ? "Votre dossier est validé." : "Votre dossier n'est pas encore validé."}
      </PageHeader>
      {(!file.isVerified || file.trucks.length === 0) && <Checklist steps={steps} />}
      <Stats>
        <Stat label="Gagné, commission déduite" value={formatTnd(money.driverNet)} />
        <Stat label="Trajets ouverts" value={String(active.length)} />
        <Stat label="Trajets réalisés" value={formatNumber(file.totalTrips)} />
        <Stat label="Note moyenne" value={file.rating > 0 ? `${formatNumber(file.rating)}/5` : "Aucune"} />
      </Stats>

      {negotiations.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl">Offres en discussion</h2>
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {negotiations.map((item) => (
              <NegotiationCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl">Prochains trajets</h2>
          <ButtonLink href="/driver/trips" variant="quiet">
            Tous les trajets
          </ButtonLink>
        </div>
        {upcoming.length === 0 ? (
          <Empty title="Aucun trajet ouvert">
            {file.isVerified ? "Publiez votre prochain trajet pour recevoir des réservations." : "Vous pourrez publier dès que votre dossier sera validé."}
          </Empty>
        ) : (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {upcoming.slice(0, TRIPS_SHOWN).map((trip) => (
              <DriverTripCard key={trip.id} trip={trip} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
