import { describe, expect, it } from "vitest";
import { formatDayTime, formatDuration, formatWeight, initials } from "./format";

describe("format", () => {
  it("shows Tunisian time", () => expect(formatDayTime(new Date("2026-12-29T05:00:00Z"))).toBe("mar. 29 déc. à 06:00"));
  it("switches from kilos to tonnes", () => expect([formatWeight(850), formatWeight(12500)]).toEqual(["850 kg", "12,5 t"]));
  it("writes durations", () => expect([formatDuration(45), formatDuration(120), formatDuration(245)]).toEqual(["45 min", "2 h", "4 h 05"]));
  it("keeps two initials", () => expect(initials("nizar Ben Salah")).toBe("NB"));
});
