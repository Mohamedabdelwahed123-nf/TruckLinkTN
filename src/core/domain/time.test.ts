import { describe, expect, it } from "vitest";
import { startOfTunisDay, withTunisZone } from "./time";

describe("Tunisian time", () => {
  it("reads form dates as Tunisian time, whatever the server's zone", () => {
    expect(new Date(String(withTunisZone("2026-12-29T06:00"))).toISOString()).toBe("2026-12-29T05:00:00.000Z");
    expect(new Date(String(withTunisZone("2026-12-29"))).toISOString()).toBe("2026-12-28T23:00:00.000Z");
  });

  it("leaves complete dates alone", () => {
    const date = new Date();
    expect(withTunisZone(date)).toBe(date);
    expect(withTunisZone("2026-12-29T06:00:00.000Z")).toBe("2026-12-29T06:00:00.000Z");
  });

  it("starts the day at midnight in Tunis", () => {
    expect(startOfTunisDay(new Date("2026-12-28T23:30:00Z")).toISOString()).toBe("2026-12-28T23:00:00.000Z");
    expect(startOfTunisDay(new Date("2026-12-28T22:30:00Z")).toISOString()).toBe("2026-12-27T23:00:00.000Z");
  });
});
