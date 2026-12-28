import type { Label, Tone } from "@/lib/labels";
import { cn } from "@/lib/utils";

const TONES: Readonly<Record<Tone, string>> = {
  neutral: "bg-raised text-soft",
  amber: "bg-amber-soft text-amber",
  good: "bg-good-soft text-good",
  info: "bg-info-soft text-info",
  bad: "bg-bad-soft text-bad",
};

export function Pill({ label, className }: Readonly<{ label: Label; className?: string }>) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", TONES[label.tone], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label.text}
    </span>
  );
}
