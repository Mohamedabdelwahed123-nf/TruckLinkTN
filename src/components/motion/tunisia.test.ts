import { describe, expect, it } from "vitest";
import { CITIES } from "@/core/domain/geo";
import { isInland, MAP_HEIGHT, MAP_WIDTH, pointOnRoute, project } from "./tunisia";

describe("map of Tunisia", () => {
  it.each(CITIES.map((city) => [city.name, city] as const))("places %s inside the drawing", (_name, city) => {
    const { x, y } = project(city);
    expect(x > 0 && x < MAP_WIDTH && y > 0 && y < MAP_HEIGHT).toBe(true);
  });

  it("knows land from sea", () => {
    expect(isInland(project({ lat: 35.4, lng: 9.6 }))).toBe(true);
    expect(isInland(project({ lat: 34.3, lng: 11.2 }))).toBe(false);
  });

  it("starts and ends routes on the cities", () => {
    const [a, b] = [project(CITIES[0]), project(CITIES[4])];
    expect(pointOnRoute(a, b, 0)).toEqual(a);
    expect(pointOnRoute(a, b, 1).x).toBeCloseTo(b.x);
  });
});
