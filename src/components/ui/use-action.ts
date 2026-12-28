"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/server/run-action";

interface Options {
  readonly success?: string;
  /** Shows failures as a toast, for actions without a form around them. */
  readonly toastErrors?: boolean;
}

const OFFLINE = { ok: false, error: "Connexion impossible. Vérifiez votre réseau puis réessayez." } as const;

export function useAction<I, T>(action: (input: I) => Promise<ActionResult<T>>, { success, toastErrors }: Options = {}) {
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<Extract<ActionResult<T>, { ok: false }> | null>(null);

  function run(input: I): Promise<ActionResult<T>> {
    return new Promise((resolve) => {
      startTransition(async () => {
        const result: ActionResult<T> = await action(input).catch(() => OFFLINE);
        setFailure(result.ok ? null : result);
        if (result.ok && success) toast.success(success);
        if (!result.ok && toastErrors) toast.error(result.error);
        resolve(result);
      });
    });
  }

  return { run, pending, error: failure?.error ?? null, fields: failure?.fields ?? {} };
}
