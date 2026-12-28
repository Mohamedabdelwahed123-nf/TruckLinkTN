import { describe, expect, it } from "vitest";
import { summarisePayments, type PaymentLine } from "./finance";

const line = (over: Partial<PaymentLine>): PaymentLine => ({
  amount: 100,
  adminCommission: 5,
  paymentMethod: "ONLINE",
  status: "SUCCESS",
  settlementStatus: "PENDING",
  ...over,
});

describe("summarisePayments", () => {
  it("cash: the driver holds the money and owes the commission", () => {
    expect(summarisePayments([line({ paymentMethod: "CASH", amount: 400, adminCommission: 20 })])).toMatchObject({
      driverNet: 380,
      commission: 20,
      commissionDue: 20,
      payoutDue: 0,
    });
  });

  it("online: the platform holds the money and owes the net amount", () => {
    expect(summarisePayments([line({ amount: 400, adminCommission: 20 })])).toMatchObject({ commissionDue: 0, payoutDue: 380 });
  });

  it("ignores settled amounts in what is due, but not in the totals", () => {
    const summary = summarisePayments([line({ settlementStatus: "SETTLED" }), line({ paymentMethod: "CASH", settlementStatus: "SETTLED" })]);
    expect(summary).toMatchObject({ driverNet: 190, commission: 10, commissionDue: 0, payoutDue: 0 });
  });

  it("counts cash not yet received apart", () => {
    const summary = summarisePayments([line({ paymentMethod: "CASH", status: "PENDING" }), line({ status: "FAILED" })]);
    expect(summary).toMatchObject({ gross: 0, driverNet: 0, commissionDue: 0, awaitingDelivery: 95 });
  });
});
