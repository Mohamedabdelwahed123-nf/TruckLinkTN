import type { DocumentType } from "@prisma/client";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { Pill } from "@/components/ui/pill";
import { formatFullDay } from "@/lib/format";
import { DOCUMENT_LABELS, DOCUMENT_STATUS_LABELS } from "@/lib/labels";
import { getDriverFile } from "@/server/queries/driver";
import { requireUser } from "@/server/session";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Mes documents" };

export default async function DocumentsPage() {
  const { documents, isVerified } = await getDriverFile(await requireUser("DRIVER", "/driver/documents"));
  return (
    <>
      <PageHeader title="Mes documents">
        {isVerified ? "Votre dossier est validé. " : "Les cinq documents sont nécessaires pour publier un trajet. "}
        Vous et notre équipe de vérification êtes seuls à pouvoir les ouvrir.
      </PageHeader>
      <ul className="panel divide-y divide-line">
        {(Object.entries(DOCUMENT_LABELS) as [DocumentType, string][]).map(([type, label]) => {
          const document = documents.find((item) => item.type === type);
          return (
            <li key={type} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <h2 className="text-lg">{label}</h2>
                {document ? (
                  <p className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-soft">
                    <Pill label={DOCUMENT_STATUS_LABELS[document.status]} />
                    Envoyé le {formatFullDay(document.createdAt)}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-soft">JPG, PNG, WebP ou PDF, 4 Mo maximum</p>
                )}
                {document?.adminNotes && <p className="mt-2 text-sm text-bad">{document.adminNotes}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {document && (
                  <a href={`/api/documents/${document.id}`} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center text-sm">
                    Ouvrir
                    <span className="sr-only"> : {label} (nouvel onglet)</span>
                  </a>
                )}
                {document?.status !== "VALID" && <UploadForm type={type} label={label} replace={Boolean(document)} />}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
