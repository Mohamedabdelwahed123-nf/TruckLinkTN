import type { Position } from "@/core/domain/tracking";

/** Simplified border of Tunisia, clockwise from Tabarka. [longitude, latitude] */
const BORDER: readonly (readonly [number, number])[] = [
  [8.62, 36.94], [8.95, 37.06], [9.21, 37.23], [9.51, 37.34], [9.85, 37.34], [10.07, 37.25], [10.21, 37.18], [10.14, 37.04],
  [10.34, 36.89], [10.28, 36.77], [10.45, 36.72], [10.57, 36.86], [11.03, 37.08], [11.12, 36.85], [10.95, 36.63], [10.72, 36.45],
  [10.58, 36.37], [10.48, 36.1], [10.63, 35.83], [10.84, 35.77], [11.0, 35.62], [11.07, 35.49], [11.15, 35.23], [11.0, 35.08],
  [10.86, 34.87], [10.74, 34.69], [10.4, 34.45], [10.12, 34.3], [10.02, 34.1], [10.12, 33.88], [10.34, 33.72], [10.72, 33.71],
  [10.75, 33.88], [11.04, 33.83], [11.02, 33.62], [11.12, 33.48], [11.24, 33.28], [11.56, 33.16], [11.47, 32.63], [11.45, 32.37],
  [10.95, 32.08], [10.64, 31.76], [10.27, 31.7], [9.95, 31.38], [10.06, 30.96], [9.97, 30.54], [9.48, 30.23], [9.3, 31.2],
  [9.06, 32.1], [8.44, 32.51], [8.35, 32.75], [7.75, 33.21], [7.61, 33.34], [7.52, 34.1], [7.83, 34.41], [8.14, 34.66],
  [8.25, 34.93], [8.31, 35.3], [8.37, 35.65], [8.22, 36.0], [8.35, 36.42], [8.17, 36.51], [8.41, 36.74],
];

const LAT_NORTH = 37.45;
const LAT_SOUTH = 30.15;
const LNG_WEST = 7.45;
/** Shrinks longitudes so the country keeps its real proportions. */
const LNG_SCALE = Math.cos((34 * Math.PI) / 180);
const LNG_EAST = 11.65;

export const MAP_HEIGHT = 1000;
const SCALE = MAP_HEIGHT / (LAT_NORTH - LAT_SOUTH);
export const MAP_WIDTH = Math.round((LNG_EAST - LNG_WEST) * LNG_SCALE * SCALE);

export interface Point {
  readonly x: number;
  readonly y: number;
}

export function project({ lat, lng }: Position): Point {
  return { x: (lng - LNG_WEST) * LNG_SCALE * SCALE, y: (LAT_NORTH - lat) * SCALE };
}

export const BORDER_POINTS: readonly Point[] = BORDER.map(([lng, lat]) => project({ lat, lng }));

export function isInland({ x, y }: Point): boolean {
  return BORDER_POINTS.reduce((inside, a, index) => {
    const b = BORDER_POINTS[(index + BORDER_POINTS.length - 1) % BORDER_POINTS.length];
    const crosses = a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x;
    return crosses ? !inside : inside;
  }, false);
}

/** Control point that bends a route slightly, so return trips do not overlap. */
export function bend(from: Point, to: Point, amount = 0.14): Point {
  return { x: (from.x + to.x) / 2 - (to.y - from.y) * amount, y: (from.y + to.y) / 2 + (to.x - from.x) * amount };
}

export function pointOnRoute(from: Point, to: Point, t: number): Point {
  const c = bend(from, to);
  const u = 1 - t;
  return { x: u * u * from.x + 2 * u * t * c.x + t * t * to.x, y: u * u * from.y + 2 * u * t * c.y + t * t * to.y };
}
