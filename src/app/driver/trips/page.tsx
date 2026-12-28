import type { Metadata } from "next";
import { DriverTripCard } from "@/components/driver/driver-trip-card";
import { PageHeader } from "@/components/shell/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { getDriverTrips, type DriverTrip } from "@/server/queries/driver";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Mes trajets" };

function Group({ title, trips }: Readonly<{ title: string; trips: readonly DriverTrip[] }>) {
  if (trips.length === 0) return null;
  return (
    <section className="mb-12">
      <h2 className="mb-4 text-xl">{title}</h2>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {trips.map((trip) => (
          <DriverTripCard key={trip.id} trip={trip} />
        ))}
      </div>
    </section>
  );
}

export default async function DriverTripsPage() {
  const trips = await getDriverTrips(await requireUser("DRIVER", "/driver/trips"));
  const isOpen = ({ status }: DriverTrip) => status === "AVAILABLE" || status === "FULL";
  return (
    <>
      <PageHeader
        title="Mes trajets"
        action={
          <ButtonLink href="/driver/trips/new" arrow>
            Publier un trajet
          </ButtonLink>
        }
      />
      {trips.length === 0 && <Empty title="Aucun trajet pour l'instant">Vos trajets publiés, en cours et terminés s&apos;afficheront ici.</Empty>}
      <Group title="En route" trips={trips.filter(({ status }) => status === "IN_PROGRESS")} />
      <Group title="Ouverts" trips={trips.filter(isOpen).toReversed()} />
      <Group title="Passés" trips={trips.filter(({ status }) => status === "COMPLETED" || status === "CANCELLED")} />
    </>
  );
}
