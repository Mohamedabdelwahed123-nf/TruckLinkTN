"use client";

import { createContext, use, useId, useState } from "react";
import type { ActionResult } from "@/server/run-action";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { useAction } from "./use-action";

const FieldErrors = createContext<Readonly<Record<string, string>>>({});

interface ActionFormProps<T> {
  /** The server validates the values, so any action can receive the raw form. */
  readonly action: (input: never) => Promise<ActionResult<T>>;
  readonly submit: string;
  readonly success?: string;
  readonly values?: Readonly<Record<string, unknown>>;
  readonly onDone?: (data: T, form: Readonly<Record<string, unknown>>) => void | Promise<void>;
  readonly children: React.ReactNode;
  readonly className?: string;
  readonly arrow?: boolean;
  readonly resetOnDone?: boolean;
}

/** Empty inputs are left out, so optional fields stay undefined. */
function readForm(form: HTMLFormElement): Record<string, unknown> {
  return Object.fromEntries([...new FormData(form)].filter(([, value]) => value !== ""));
}

export function ActionForm<T>({ action, submit, success, values, onDone, children, className, arrow, resetOnDone }: ActionFormProps<T>) {
  const { run, pending, error, fields } = useAction(action, { success });

  async function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = { ...readForm(form), ...values };
    const result = await run(input as never);
    if (!result) return;
    if (!result.ok) {
      const invalid = Object.keys(result.fields ?? {})[0];
      if (invalid) form.querySelector<HTMLElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    if (resetOnDone) form.reset();
    await onDone?.(result.data, input);
  }

  return (
    // POST, so that a submit before the page is ready never puts values in the address bar.
    <form method="post" onSubmit={onSubmit} className={cn("flex flex-col gap-5", className)}>
      <FieldErrors value={fields}>{children}</FieldErrors>
      {error && Object.keys(fields).length === 0 && (
        <p role="alert" className="rounded-field bg-bad-soft px-4 py-3 text-sm text-bad">
          {error}
        </p>
      )}
      <Button type="submit" arrow={arrow} pending={pending} className="self-start">
        {submit}
      </Button>
    </form>
  );
}

interface FieldProps extends React.ComponentProps<"input"> {
  readonly label: string;
  readonly name: string;
  readonly hint?: string;
  readonly unit?: string;
}

function Wrapper({ id, name, label, hint, children }: { id: string; name: string; label: string; hint?: string; children: React.ReactNode }) {
  const error = use(FieldErrors)[name];
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {(error ?? hint) && (
        <p id={`${id}-note`} className={cn("text-sm", error ? "text-bad" : "text-soft")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

function useField(name: string, hint?: string) {
  const id = useId();
  const error = use(FieldErrors)[name];
  return { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-note` : undefined };
}

export function Field({ label, name, hint, unit, className, ...props }: FieldProps) {
  const field = useField(name, hint);
  return (
    <Wrapper id={field.id} name={name} label={label} hint={hint}>
      <span className="relative block">
        <input {...field} {...props} className={cn("field", unit && "pr-14", className)} />
        {unit && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-soft">{unit}</span>}
      </span>
    </Wrapper>
  );
}

export function PasswordField({ label, name, hint, ...props }: FieldProps) {
  const field = useField(name, hint);
  const [shown, setShown] = useState(false);
  return (
    <Wrapper id={field.id} name={name} label={label} hint={hint}>
      <span className="relative block">
        <input {...field} {...props} type={shown ? "text" : "password"} className="field pr-24" />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={`${shown ? "Masquer" : "Afficher"} : ${label}`}
          className="absolute inset-y-0 right-1 rounded-field px-3 text-sm text-soft hover:text-cream"
        >
          {shown ? "Masquer" : "Afficher"}
        </button>
      </span>
    </Wrapper>
  );
}

interface SelectFieldProps extends React.ComponentProps<"select"> {
  readonly label: string;
  readonly name: string;
  readonly hint?: string;
  readonly placeholder?: string;
  readonly options: readonly (string | { readonly value: string; readonly label: string })[];
}

export function SelectField({ label, name, hint, options, placeholder, ...props }: SelectFieldProps) {
  const field = useField(name, hint);
  return (
    <Wrapper id={field.id} name={name} label={label} hint={hint}>
      <select {...field} {...props} className="field">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const { value, label: text } = typeof option === "string" ? { value: option, label: option } : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </Wrapper>
  );
}

export function TextField({ label, name, hint, ...props }: React.ComponentProps<"textarea"> & { label: string; name: string; hint?: string }) {
  const field = useField(name, hint);
  return (
    <Wrapper id={field.id} name={name} label={label} hint={hint}>
      <textarea rows={3} {...field} {...props} className="field" />
    </Wrapper>
  );
}
