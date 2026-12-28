import { describe, expect, it } from "vitest";
import { COMMISSION_RATE, formatTnd, splitPayment } from "./money";

describe("splitPayment", () => {
  it("takes the platform commission out of the agreed price", () => {
    expect(COMMISSION_RATE).toBe(0.05);
    expect(splitPayment(400)).toEqual({ amount: 400, commission: 20, driverNet: 380 });
  });

  it("rounds to the millime and never loses a millime", () => {
    const { amount, commission, driverNet } = splitPayment(333.335);
    expect(commission).toBe(16.667);
    expect(Number((commission + driverNet).toFixed(3))).toBe(amount);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])("refuses the amount %s", (value) => {
    expect(() => splitPayment(value)).toThrow("Montant invalide");
  });
});

describe("formatTnd", () => {
  it("shows whole amounts without decimals", () => {
    expect(formatTnd(1250).replace(/\s/g, " ")).toBe("1 250 TND");
  });

  it("shows millimes only when there are some", () => {
    expect(formatTnd(16.667)).toBe("16,667 TND");
  });
});
