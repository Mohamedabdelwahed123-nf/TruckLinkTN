import { describe, expect, it } from "vitest";
import { countPerDay } from "./activity";

describe("countPerDay", () => {
  it("counts each Tunisian day and keeps empty days", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    // 23:30 UTC on the 27th is already the 28th in Tunis.
    const result = countPerDay([new Date("2026-12-27T23:30:00Z"), now, new Date("2026-12-26T10:00:00Z")], 3, now);
    expect(result.map(({ count }) => count)).toEqual([1, 0, 2]);
  });

  it("ignores dates outside the period", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    expect(countPerDay([new Date("2026-12-01T12:00:00Z")], 2, now).map(({ count }) => count)).toEqual([0, 0]);
  });
});
