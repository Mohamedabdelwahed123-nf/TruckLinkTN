import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { getDriverFile } from "@/server/queries/driver";
import { requireUser } from "@/server/session";
import { TripForm } from "./trip-form";

export const metadata: Metadata = { title: "Publier un trajet" };

export default async function NewTripPage() {
  const { isVerified, trucks: allTrucks } = await getDriverFile(await requireUser("DRIVER", "/driver/trips/new"));
  const trucks = allTrucks.filter((truck) => truck.isVerified);
  return (
    <>
      <PageHeader title="Publier un trajet" />
      {!isVerified && (
        <Empty title="Votre dossier doit être validé" action={<ButtonLink href="/driver/documents">Voir mes documents</ButtonLink>}>
          Notre équipe vérifie chaque chauffeur avant son premier trajet.
        </Empty>
      )}
      {isVerified && allTrucks.length === 0 && (
        <Empty title="Ajoutez d'abord un camion" action={<ButtonLink href="/driver/truck/new">Ajouter un camion</ButtonLink>}>
          Un trajet est toujours lié à un camion et à sa charge utile.
        </Empty>
      )}
      {isVerified && allTrucks.length > 0 && trucks.length === 0 && (
        <Empty title="Votre camion est en vérification">Notre équipe contrôle chaque camion ajouté ou modifié. Vous pourrez publier juste après.</Empty>
      )}
      {isVerified && trucks.length > 0 && <TripForm trucks={trucks} />}
    </>
  );
}
