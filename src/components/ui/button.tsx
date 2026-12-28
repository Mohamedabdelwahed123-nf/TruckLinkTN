import { ArrowRight, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "danger" | "quiet";

const BASE =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-medium transition duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100";

const VARIANTS: Readonly<Record<Variant, string>> = {
  primary: "bg-cream px-5 text-black hover:bg-white",
  outline: "border border-line-strong px-5 text-cream hover:border-cream hover:bg-raised",
  danger: "border border-bad/50 px-5 text-bad hover:bg-bad-soft",
  quiet: "px-3 text-soft hover:text-cream",
};

interface StyleProps {
  readonly variant?: Variant;
  /** Adds the round arrow that marks the main action of a page. */
  readonly arrow?: boolean;
}

function Arrow() {
  return (
    <span className="-mr-4 grid size-9 place-items-center rounded-full bg-black text-cream transition-transform duration-300 ease-road group-hover:translate-x-0.5">
      <ArrowRight aria-hidden className="size-4" />
    </span>
  );
}

interface ButtonProps extends React.ComponentProps<"button">, StyleProps {
  readonly pending?: boolean;
}

export function Button({ variant = "primary", arrow, pending, disabled, className, children, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || pending} aria-busy={pending} className={cn(BASE, VARIANTS[variant], className)} {...props}>
      {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
      {arrow && !pending && <Arrow />}
    </button>
  );
}

export function ButtonLink({ variant = "primary", arrow, className, children, ...props }: React.ComponentProps<typeof Link> & StyleProps) {
  return (
    <Link className={cn(BASE, VARIANTS[variant], className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </Link>
  );
}
