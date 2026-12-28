"use client";

import type { DocumentType } from "@prisma/client";
import { LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAction } from "@/components/ui/use-action";
import { submitDocumentAction } from "@/server/actions";

const MAX_BYTES = 4 * 1024 * 1024;

interface UploadFormProps {
  readonly type: DocumentType;
  readonly label: string;
  readonly replace: boolean;
}

/** Sends the file as soon as it is chosen. */
export function UploadForm({ type, label, replace }: UploadFormProps) {
  const { run, pending } = useAction(submitDocumentAction, { success: "Document envoyé.", toastErrors: true });

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      input.value = "";
      toast.error("Ce fichier dépasse 4 Mo. Réduisez la photo puis réessayez.");
      return;
    }
    const form = new FormData();
    form.set("type", type);
    form.set("file", file);
    await run(form);
    input.value = "";
  }

  const Icon = pending ? LoaderCircle : Upload;
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line-strong px-5 text-sm font-medium transition-colors hover:border-cream hover:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber has-disabled:opacity-50">
      <Icon aria-hidden className={pending ? "size-4 animate-spin" : "size-4"} />
      {replace ? "Remplacer" : "Envoyer"}
      <span className="sr-only"> : {label}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={onChange} disabled={pending} className="sr-only" />
    </label>
  );
}
