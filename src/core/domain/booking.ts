export type BookingStatus =
  | "PENDING_NEGOTIATION"
  | "NEGOTIATION_FAILED"
  | "CONFIRMED"
  | "PAID"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

const NEXT: Readonly<Record<BookingStatus, readonly BookingStatus[]>> = {
  PENDING_NEGOTIATION: ["CONFIRMED", "NEGOTIATION_FAILED", "CANCELLED"],
  NEGOTIATION_FAILED: [],
  CONFIRMED: ["PAID", "CANCELLED"],
  PAID: ["IN_TRANSIT", "CANCELLED"],
  IN_TRANSIT: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const canMove = (from: BookingStatus, to: BookingStatus): boolean => NEXT[from].includes(to);
export const canPay = (status: BookingStatus): boolean => canMove(status, "PAID");
export const canCancel = (status: BookingStatus): boolean => canMove(status, "CANCELLED");
export const canReview = (status: BookingStatus): boolean => status === "DELIVERED";

const TRACKABLE: readonly BookingStatus[] = ["PAID", "IN_TRANSIT", "DELIVERED"];
export const isTrackable = (status: BookingStatus): boolean => TRACKABLE.includes(status);

/** From confirmation on, the cargo has a reserved place in the truck. */
export const holdsCapacity = (status: BookingStatus): boolean => status === "CONFIRMED" || isTrackable(status);
