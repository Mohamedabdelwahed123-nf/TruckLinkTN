import { roundTnd } from "./money";

export interface PaymentLine {
  readonly amount: number;
  readonly adminCommission: number;
  readonly paymentMethod: "CASH" | "ONLINE";
  readonly status: "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
  readonly settlementStatus: "PENDING" | "SETTLED";
}

export interface FinanceSummary {
  readonly gross: number;
  readonly commission: number;
  readonly driverNet: number;
  /** Commission on cash trips that drivers still owe the platform. */
  readonly commissionDue: number;
  /** Share of online payments the platform still owes drivers. */
  readonly payoutDue: number;
  /** Net amount of cash to be collected at delivery. */
  readonly awaitingDelivery: number;
}

const total = (lines: readonly PaymentLine[], value: (line: PaymentLine) => number): number =>
  roundTnd(lines.reduce((sum, line) => sum + value(line), 0));
const net = (line: PaymentLine) => line.amount - line.adminCommission;

export function summarisePayments(lines: readonly PaymentLine[]): FinanceSummary {
  const received = lines.filter((line) => line.status === "SUCCESS");
  const unsettled = received.filter((line) => line.settlementStatus === "PENDING");

  return {
    gross: total(received, (line) => line.amount),
    commission: total(received, (line) => line.adminCommission),
    driverNet: total(received, net),
    commissionDue: total(unsettled.filter((line) => line.paymentMethod === "CASH"), (line) => line.adminCommission),
    payoutDue: total(unsettled.filter((line) => line.paymentMethod === "ONLINE"), net),
    awaitingDelivery: total(lines.filter((line) => line.status === "PENDING"), net),
  };
}
