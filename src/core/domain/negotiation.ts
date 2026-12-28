import type { BookingStatus } from "./booking";
import { AppError } from "./errors";
import { roundTnd } from "./money";

export type Party = "CLIENT" | "DRIVER";
export type OfferAction = "ACCEPT" | "REJECT" | "COUNTER";
export type NegotiationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
export type OfferStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "COUNTERED";

export interface Offer {
  readonly amount: number;
  readonly proposedBy: Party;
  readonly status: OfferStatus;
}

export interface NegotiationState {
  readonly status: NegotiationStatus;
  readonly lastOffer: Offer;
  /** What the driver asked for when publishing the trip. */
  readonly askedPrice: number;
}

/** Below this share of the asked price, an offer is not worth the driver's time. */
export const MIN_OFFER_RATIO = 0.2;
export const lowestOffer = (askedPrice: number): number => Math.ceil(askedPrice * MIN_OFFER_RATIO);

export interface OfferResponse {
  readonly by: Party;
  readonly action: OfferAction;
  readonly amount?: number;
}

export interface NegotiationOutcome {
  readonly negotiationStatus: NegotiationStatus;
  readonly bookingStatus: BookingStatus;
  readonly previousOfferStatus: OfferStatus;
  readonly agreedPrice: number | null;
  readonly newOffer: Offer | null;
}

export function respondToOffer({ status, lastOffer, askedPrice }: NegotiationState, response: OfferResponse): NegotiationOutcome {
  if (status !== "PENDING" || lastOffer.status !== "PENDING") {
    throw new AppError("CONFLICT", "Cette négociation est déjà terminée.");
  }
  if (lastOffer.proposedBy === response.by) {
    throw new AppError("FORBIDDEN", "C'est à l'autre partie de répondre à cette offre.");
  }

  switch (response.action) {
    case "ACCEPT":
      return {
        negotiationStatus: "ACCEPTED",
        bookingStatus: "CONFIRMED",
        previousOfferStatus: "ACCEPTED",
        agreedPrice: lastOffer.amount,
        newOffer: null,
      };
    case "REJECT":
      return {
        negotiationStatus: "REJECTED",
        bookingStatus: "NEGOTIATION_FAILED",
        previousOfferStatus: "REJECTED",
        agreedPrice: null,
        newOffer: null,
      };
    case "COUNTER":
      return {
        negotiationStatus: "PENDING",
        bookingStatus: "PENDING_NEGOTIATION",
        previousOfferStatus: "COUNTERED",
        agreedPrice: null,
        newOffer: { amount: counterAmount(lastOffer, askedPrice, response.amount), proposedBy: response.by, status: "PENDING" },
      };
  }
}

function counterAmount(lastOffer: Offer, askedPrice: number, amount: number | undefined): number {
  if (amount === undefined || !Number.isFinite(amount) || amount <= 0) {
    throw new AppError("INVALID", "Montant de la contre-offre invalide.");
  }
  const rounded = roundTnd(amount);
  if (rounded === lastOffer.amount) {
    throw new AppError("INVALID", "Votre contre-offre est identique à l'offre reçue. Acceptez-la plutôt.");
  }
  if (rounded > askedPrice || rounded < lowestOffer(askedPrice)) {
    throw new AppError("INVALID", `Proposez un prix entre ${lowestOffer(askedPrice)} et ${askedPrice} TND.`);
  }
  return rounded;
}
