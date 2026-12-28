"use client";

import { useRef } from "react";
import type { ActionResult } from "@/server/run-action";
import { Button } from "./button";
import { useAction } from "./use-action";

interface ActionButtonProps {
  readonly action: (input: never) => Promise<ActionResult<unknown>>;
  readonly values: Readonly<Record<string, unknown>>;
  readonly children: React.ReactNode;
  readonly success: string;
  readonly variant?: React.ComponentProps<typeof Button>["variant"];
  /** Asks before running: what will happen, in one sentence. */
  readonly confirm?: { readonly title: string; readonly text: string; readonly yes: string };
}

export function ActionButton({ action, values, children, success, variant = "outline", confirm }: ActionButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, pending } = useAction(action, { success, toastErrors: true });
  const execute = () => {
    dialog.current?.close();
    void run(values as never);
  };

  return (
    <>
      <Button variant={variant} pending={pending} onClick={confirm ? () => dialog.current?.showModal() : execute}>
        {children}
      </Button>
      {confirm && (
        <dialog
          ref={dialog}
          aria-label={confirm.title}
          className="panel m-auto w-[min(28rem,calc(100vw-2rem))] bg-panel p-6 text-left text-cream backdrop:bg-black/70 backdrop:backdrop-blur-sm"
        >
          <h2 className="text-xl">{confirm.title}</h2>
          <p className="mt-2 text-soft">{confirm.text}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant={variant === "danger" ? "danger" : "primary"} onClick={execute}>
              {confirm.yes}
            </Button>
            <Button variant="outline" onClick={() => dialog.current?.close()}>
              Retour
            </Button>
          </div>
        </dialog>
      )}
    </>
  );
}
