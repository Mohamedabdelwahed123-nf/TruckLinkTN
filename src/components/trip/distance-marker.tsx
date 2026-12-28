import { formatNumber } from "@/lib/format";

/** A roadside kilometre stone, as seen along Tunisian roads. */
export function DistanceMarker({ km }: Readonly<{ km: number }>) {
  return (
    <span className="figures inline-flex w-14 shrink-0 flex-col overflow-hidden rounded-t-full border border-black/60 bg-cream text-center leading-none text-black">
      <span aria-hidden className="h-3.5 bg-amber" />
      <span className="pt-1 text-xl font-semibold">{formatNumber(km)}</span>
      <span className="pb-1 text-xs font-medium">km</span>
    </span>
  );
}
