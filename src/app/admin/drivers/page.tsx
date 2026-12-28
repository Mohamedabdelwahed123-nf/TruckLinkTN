import type { DocumentType } from "@prisma/client";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Pill } from "@/components/ui/pill";
import { driverSteps } from "@/core/domain/driver-file";
import { formatFullDay } from "@/lib/format";
import { DOCUMENT_LABELS, DOCUMENT_STATUS_LABELS } from "@/lib/labels";
import { isStoredFile } from "@/lib/stored-file";
import { approveDriverAction, verifyTruckAction } from "@/server/actions";
import { getAdminDrivers, type AdminDriver } from "@/server/queries/admin";
import { requireUser } from "@/server/session";
import { RejectForm } from "./reject-form";

export const metadata: Metadata = { title: "Chauffeurs" };

const DOCUMENTS = Object.entries(DOCUMENT_LABELS) as [DocumentType, string][];

function DocumentList({ documents }: Readonly<{ documents: AdminDriver["documents"] }>) {
  return (
    <ul className="mt-5 divide-y divide-line border-y">
      {DOCUMENTS.map(([type, label]) => {
        const document = documents.find((item) => item.type === type);
        return (
          <li key={type} className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-sm">
            {document && isStoredFile(document.url) ? (
              <a href={`/api/documents/${document.id}`} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center">
                {label}
                <span className="sr-only"> (nouvel onglet)</span>
              </a>
            ) : (
              <span className="text-soft">{label}</span>
            )}
            <Pill label={document ? DOCUMENT_STATUS_LABELS[document.status] : { text: "Manquant", tone: "neutral" }} />
          </li>
        );
      })}
    </ul>
  );
}

const reviewState = (driver: AdminDriver) =>
  driverSteps({ ...driver, trucks: driver.trucks.length, documentsNeeded: DOCUMENTS.length }).review;

const ORDER = { waiting: 0, todo: 1, done: 2 } as const;

function DriverCard({ driver }: Readonly<{ driver: AdminDriver }>) {
  const review = reviewState(driver);
  const label = {
    done: { text: "Vérifié", tone: "good" },
    waiting: { text: "À vérifier", tone: "amber" },
    todo: { text: "Dossier incomplet", tone: "neutral" },
  } as const;
  return (
    <article className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl">{driver.user.name}</h2>
          <p className="mt-1 text-sm text-soft wrap-anywhere">
            {driver.user.email}, {driver.user.phoneNumber}
          </p>
          <p className="mt-1 text-sm text-soft">
            Inscrit le {formatFullDay(driver.createdAt)}. {driver.trucks.map(({ brand, model }) => `${brand} ${model}`).join(", ") || "Aucun camion"}
          </p>
        </div>
        <Pill label={label[review]} />
      </div>
      {review === "done" ? (
        <details className="mt-3">
          <summary className="flex min-h-11 items-center text-sm text-soft hover:text-cream">Voir les documents</summary>
          <DocumentList documents={driver.documents} />
        </details>
      ) : (
        <DocumentList documents={driver.documents} />
      )}
      {review === "done" &&
        driver.trucks
          .filter((truck) => !truck.isVerified)
          .map((truck) => (
            <div key={truck.id} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
              <p>
                Camion à vérifier : {truck.brand} {truck.model}
                <span className="block text-soft">
                  {truck.truckType}, {truck.payloadMax} t, n° {truck.vin}
                </span>
              </p>
              <ActionButton action={verifyTruckAction} values={{ truckId: truck.id }} success="Camion validé.">
                Valider le camion
              </ActionButton>
            </div>
          ))}
      {review === "done" && (
        <div className="mt-4">
          <RejectForm driverId={driver.id} label="Retirer la validation" />
        </div>
      )}
      {review === "waiting" && (
        <div className="mt-5 flex flex-wrap gap-3">
          <ActionButton variant="primary" action={approveDriverAction} values={{ driverId: driver.id, documentIds: driver.documents.map(({ id }) => id) }} success="Chauffeur validé.">
            Valider le dossier
          </ActionButton>
          <RejectForm driverId={driver.id} label="Refuser le dossier" />
        </div>
      )}
    </article>
  );
}

export default async function AdminDriversPage() {
  const drivers = await getAdminDrivers(await requireUser("ADMIN", "/admin/drivers"));
  return (
    <>
      <PageHeader title="Chauffeurs">Ouvrez chaque document avant de valider. Un chauffeur validé peut publier des trajets aussitôt.</PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {drivers.toSorted((a, b) => ORDER[reviewState(a)] - ORDER[reviewState(b)]).map((driver) => (
          <DriverCard key={driver.id} driver={driver} />
        ))}
      </div>
    </>
  );
}
