import { describe, expect, it } from "vitest";
import { computeTracking } from "./tracking";

const START = new Date("2027-01-10T08:00:00Z");
const base = { from: "Tunis", to: "Sfax", startedAt: START };

describe("computeTracking", () => {
  it("stays at the departure city before the trip starts", () => {
    const t = computeTracking({ ...base, status: "AVAILABLE", startedAt: null, now: START });
    expect(t).toMatchObject({ progress: 0, phase: "WAITING", etaMinutes: null });
    expect(t?.position.lat).toBeCloseTo(36.8, 1);
  });

  it("moves along the route while in progress", () => {
    const now = new Date(START.getTime() + 2 * 3600_000);
    const t = computeTracking({ ...base, status: "IN_PROGRESS", now });
    expect(t?.phase).toBe("MOVING");
    expect(t?.progress).toBeGreaterThan(0.3);
    expect(t?.progress).toBeLessThan(0.7);
    expect(t?.position.lat).toBeLessThan(36.8);
    expect(t?.position.lat).toBeGreaterThan(34.7);
    expect(t?.etaMinutes).toBeGreaterThan(0);
  });

  it("never claims to have arrived before the driver confirms delivery", () => {
    const now = new Date(START.getTime() + 48 * 3600_000);
    const t = computeTracking({ ...base, status: "IN_PROGRESS", now });
    expect(t?.progress).toBe(0.98);
    expect(t?.phase).toBe("ARRIVING");
  });

  it("is at the destination once completed", () => {
    const t = computeTracking({ ...base, status: "COMPLETED", now: START });
    expect(t).toMatchObject({ progress: 1, phase: "DELIVERED", etaMinutes: 0 });
    expect(t?.position.lat).toBeCloseTo(34.74, 1);
  });

  it("returns null for a route it cannot place on the map", () => {
    expect(computeTracking({ ...base, to: "Paris", status: "IN_PROGRESS", now: START })).toBeNull();
  });
});
