import { describe, expect, it } from "vitest";
import { canCancel, canMove, canPay, canReview, holdsCapacity, isTrackable } from "./booking";

describe("booking life cycle", () => {
  it("follows negotiation, confirmation, payment, transit, delivery", () => {
    expect(canMove("PENDING_NEGOTIATION", "CONFIRMED")).toBe(true);
    expect(canMove("CONFIRMED", "PAID")).toBe(true);
    expect(canMove("PAID", "IN_TRANSIT")).toBe(true);
    expect(canMove("IN_TRANSIT", "DELIVERED")).toBe(true);
  });

  it("cannot skip the payment or go backwards", () => {
    expect(canMove("CONFIRMED", "IN_TRANSIT")).toBe(false);
    expect(canMove("DELIVERED", "PAID")).toBe(false);
    expect(canMove("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("only a confirmed booking can be paid", () => {
    expect(canPay("CONFIRMED")).toBe(true);
    expect(canPay("PAID")).toBe(false);
    expect(canPay("PENDING_NEGOTIATION")).toBe(false);
  });

  it("can be cancelled until the truck leaves", () => {
    expect(canCancel("PENDING_NEGOTIATION")).toBe(true);
    expect(canCancel("CONFIRMED")).toBe(true);
    expect(canCancel("PAID")).toBe(true);
    expect(canCancel("IN_TRANSIT")).toBe(false);
  });

  it("can be reviewed only once delivered", () => {
    expect(canReview("DELIVERED")).toBe(true);
    expect(canReview("IN_TRANSIT")).toBe(false);
  });

  it("holds truck capacity from confirmation on", () => {
    expect(holdsCapacity("PENDING_NEGOTIATION")).toBe(false);
    expect(holdsCapacity("CONFIRMED")).toBe(true);
    expect(holdsCapacity("CANCELLED")).toBe(false);
  });

  it("can be tracked once paid", () => {
    expect(isTrackable("CONFIRMED")).toBe(false);
    expect(isTrackable("PAID")).toBe(true);
    expect(isTrackable("DELIVERED")).toBe(true);
  });
});
