import type { DocumentStatus, DocumentType, PaymentMethod, TripStatus } from "@prisma/client";
import type { BookingStatus } from "@/core/domain/booking";

export type Tone = "neutral" | "amber" | "good" | "info" | "bad";

export interface Label {
  readonly text: string;
  readonly tone: Tone;
}

export const BOOKING_LABELS: Readonly<Record<BookingStatus, Label>> = {
  PENDING_NEGOTIATION: { text: "En négociation", tone: "amber" },
  NEGOTIATION_FAILED: { text: "Sans accord", tone: "bad" },
  CONFIRMED: { text: "À payer", tone: "amber" },
  PAID: { text: "Départ prévu", tone: "info" },
  IN_TRANSIT: { text: "En route", tone: "info" },
  DELIVERED: { text: "Livrée", tone: "good" },
  CANCELLED: { text: "Annulée", tone: "neutral" },
};

export const TRIP_LABELS: Readonly<Record<TripStatus, Label>> = {
  AVAILABLE: { text: "Ouvert", tone: "good" },
  FULL: { text: "Complet", tone: "info" },
  IN_PROGRESS: { text: "En route", tone: "amber" },
  COMPLETED: { text: "Terminé", tone: "neutral" },
  CANCELLED: { text: "Annulé", tone: "neutral" },
};

export const DOCUMENT_LABELS: Readonly<Record<DocumentType, string>> = {
  CIN_FRONT: "Carte d'identité, recto",
  CIN_BACK: "Carte d'identité, verso",
  DRIVING_LICENSE: "Permis de conduire",
  VEHICLE_REGISTRATION: "Carte grise",
  INSURANCE: "Attestation d'assurance",
};

export const DOCUMENT_STATUS_LABELS: Readonly<Record<DocumentStatus, Label>> = {
  PENDING: { text: "En vérification", tone: "amber" },
  VALID: { text: "Validé", tone: "good" },
  INVALID: { text: "Refusé", tone: "bad" },
  EXPIRED: { text: "Expiré", tone: "bad" },
};

const TRUCK_LABELS: Readonly<Record<string, Label>> = {
  AVAILABLE: { text: "Disponible", tone: "good" },
  ON_TRIP: { text: "En route", tone: "amber" },
};

/** The database stores truck states as free text. */
export const truckLabel = (status: string): Label => TRUCK_LABELS[status] ?? { text: "Indisponible", tone: "neutral" };

export const PAYMENT_METHOD_LABELS: Readonly<Record<PaymentMethod, string>> = {
  CASH: "Espèces",
  ONLINE: "En ligne",
};
