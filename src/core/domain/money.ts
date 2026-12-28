import { AppError } from "./errors";

/** Share of the agreed price kept by the platform. */
export const COMMISSION_RATE = 0.05;

/** The Tunisian dinar has three decimals (millimes). */
const MILLIMES = 1000;

export interface PaymentSplit {
  readonly amount: number;
  readonly commission: number;
  readonly driverNet: number;
}

export function roundTnd(value: number): number {
  return Math.round((value + Number.EPSILON) * MILLIMES) / MILLIMES;
}

export function splitPayment(rawAmount: number, rate: number = COMMISSION_RATE): PaymentSplit {
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) throw new AppError("INVALID", "Montant invalide.");
  const amount = roundTnd(rawAmount);
  const commission = roundTnd(amount * rate);
  return { amount, commission, driverNet: roundTnd(amount - commission) };
}

export function formatTnd(value: number): string {
  const digits = Number.isInteger(roundTnd(value)) ? 0 : 3;
  const text = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  return `${text} TND`;
}
