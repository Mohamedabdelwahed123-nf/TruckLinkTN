import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { TruckArt } from "@/components/trip/truck-art";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Pill } from "@/components/ui/pill";
import { formatNumber } from "@/lib/format";
import { truckLabel } from "@/lib/labels";
import { getDriverFile } from "@/server/queries/driver";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Mes camions" };

export default async function TrucksPage() {
  const { trucks } = await getDriverFile(await requireUser("DRIVER", "/driver/truck"));
  return (
    <>
      <PageHeader
        title="Mes camions"
        action={
          <ButtonLink href="/driver/truck/new" arrow>
            Ajouter un camion
          </ButtonLink>
        }
      />
      {trucks.length === 0 && <Empty title="Aucun camion">Ajoutez votre camion pour pouvoir publier un trajet.</Empty>}
      <div className="grid gap-4 xl:grid-cols-2">
        {trucks.map((truck) => (
          <article key={truck.id} className="panel overflow-hidden p-5 sm:p-7">
            <TruckArt type={truck.truckType} moving={truck.status === "ON_TRIP"} className="w-full max-w-md" />
            <div className="mt-6 flex items-start justify-between gap-4">
              <h2 className="text-2xl">
                {truck.brand} {truck.model}
              </h2>
              <Pill label={truck.isVerified ? truckLabel(truck.status) : { text: "En vérification", tone: "amber" }} />
            </div>
            <p className="mt-2 text-soft">
              {truck.truckType}, {truck.year}, {formatNumber(truck.payloadMax ?? 0)} t de charge utile
            </p>
            <p className="mt-1 text-sm text-soft">N° de série {truck.vin}</p>
            <ButtonLink href={`/driver/truck/new?id=${truck.id}`} variant="outline" className="mt-5">
              Modifier
            </ButtonLink>
          </article>
        ))}
      </div>
    </>
  );
}
