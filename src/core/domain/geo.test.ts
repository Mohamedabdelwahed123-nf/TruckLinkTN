import { describe, expect, it } from "vitest";
import { CITIES, CITY_NAMES, estimateTrip, findCity } from "./geo";

describe("geo", () => {
  it("covers the 24 governorates without duplicates", () => {
    expect(CITIES).toHaveLength(24);
    expect(new Set(CITY_NAMES).size).toBe(24);
  });

  it("finds a city whatever the case, accents or surrounding spaces", () => {
    expect(findCity("  gabes ")?.name).toBe("Gabès");
    expect(findCity("SFAX")?.name).toBe("Sfax");
  });

  it("returns undefined for an unknown city", () => {
    expect(findCity("Paris")).toBeUndefined();
  });

  it("estimates Tunis-Sfax close to the real 270 km drive", () => {
    const trip = estimateTrip("Tunis", "Sfax");
    expect(trip?.distanceKm).toBeGreaterThan(240);
    expect(trip?.distanceKm).toBeLessThan(310);
    expect(trip?.durationHours).toBeGreaterThan(3);
  });

  it("gives the same distance in both directions", () => {
    expect(estimateTrip("Bizerte", "Tozeur")).toEqual(estimateTrip("Tozeur", "Bizerte"));
  });

  it("returns null when a city is unknown", () => {
    expect(estimateTrip("Tunis", "Paris")).toBeNull();
  });
});
