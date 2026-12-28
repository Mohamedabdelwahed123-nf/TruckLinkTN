import type { OfferStatus } from "@prisma/client";
import { formatTnd } from "@/core/domain/money";
import { formatDayTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Offer {
  readonly id: string;
  readonly amount: number;
  readonly proposedBy: string;
  readonly status: OfferStatus;
  readonly message: string | null;
  readonly createdAt: Date;
}

export function OfferThread({ offers, viewer, other }: Readonly<{ offers: readonly Offer[]; viewer: "CLIENT" | "DRIVER"; other: string }>) {
  return (
    <ol className="flex flex-col gap-2" aria-label="Échanges sur le prix">
      {offers.map((offer) => {
        const mine = offer.proposedBy === viewer;
        return (
          <li
            key={offer.id}
            className={cn("w-[88%] rounded-panel px-4 py-3 sm:max-w-md", mine ? "self-end rounded-br-sm bg-cream text-black" : "rounded-bl-sm bg-raised")}
          >
            <span className="flex items-baseline justify-between gap-4">
              <span className="text-sm">{mine ? "Vous" : other}</span>
              <span className="figures text-2xl font-semibold">{formatTnd(offer.amount)}</span>
            </span>
            {offer.message && <span className="mt-1 block text-sm">{offer.message}</span>}
            <span className={cn("mt-1 block text-xs", mine ? "text-black/65" : "text-soft")}>{formatDayTime(offer.createdAt)}</span>
          </li>
        );
      })}
    </ol>
  );
}
