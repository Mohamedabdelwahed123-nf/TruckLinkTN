"use client";

import { useEffect, useRef } from "react";
import { CITIES, findCity } from "@/core/domain/geo";
import { BORDER_POINTS, bend, isInland, MAP_HEIGHT, MAP_WIDTH, pointOnRoute, project, type Point } from "./tunisia";

export interface MapRoute {
  readonly from: string;
  readonly to: string;
  /** Fixed position from 0 to 1. Without it, lights travel along the route. */
  readonly progress?: number;
}

interface Leg {
  readonly from: Point;
  readonly to: Point;
  readonly progress?: number;
  readonly speed: number;
  readonly offset: number;
}

const CREAM = "225, 224, 204";
const AMBER = "242, 165, 65";
const DOT_SPACING = 17;
const TRAIL_STEPS = 30;
const TRAIL_LENGTH = 0.22;
const MAX_PIXEL_RATIO = 2;
const LABELLED = new Set(["Tunis", "Sfax", "Sousse", "Bizerte", "Gabès", "Gafsa", "Tozeur", "Tataouine", "Le Kef"]);

const LAND_DOTS: readonly Point[] = Array.from({ length: Math.ceil(MAP_HEIGHT / DOT_SPACING) }, (_, row) =>
  Array.from({ length: Math.ceil(MAP_WIDTH / DOT_SPACING) }, (_unused, column) => ({
    x: (column + (row % 2) / 2) * DOT_SPACING,
    y: row * DOT_SPACING,
  })),
)
  .flat()
  .filter(isInland);

function toLegs(routes: readonly MapRoute[]): Leg[] {
  return routes.flatMap(({ from, to, progress }, index) => {
    const [start, end] = [findCity(from), findCity(to)];
    if (!start || !end) return [];
    const [a, b] = [project(start), project(end)];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return [{ from: a, to: b, progress, speed: 34 / Math.max(length, 60), offset: (index * 0.37) % 1 }];
  });
}

function dot(ctx: CanvasRenderingContext2D, { x, y }: Point, radius: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawLand(ctx: CanvasRenderingContext2D, legs: readonly Leg[], labels: ReadonlySet<string>, font: string) {
  for (const point of LAND_DOTS) dot(ctx, point, 1.7, `rgba(${CREAM}, 0.17)`);

  ctx.strokeStyle = `rgba(${CREAM}, 0.34)`;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = "round";
  ctx.beginPath();
  BORDER_POINTS.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  for (const { from, to } of legs) {
    const control = bend(from, to);
    ctx.strokeStyle = `rgba(${AMBER}, 0.3)`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(control.x, control.y, to.x, to.y);
    ctx.stroke();
  }

  ctx.font = `600 25px ${font}`;
  ctx.textBaseline = "middle";
  for (const city of CITIES) {
    const point = project(city);
    const labelled = labels.has(city.name);
    dot(ctx, point, labelled ? 5 : 3, `rgba(${CREAM}, ${labelled ? 0.95 : 0.5})`);
    if (!labelled) continue;
    const fits = point.x + 14 + ctx.measureText(city.name).width < MAP_WIDTH;
    ctx.textAlign = fits ? "left" : "right";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    ctx.strokeText(city.name, point.x + (fits ? 13 : -13), point.y);
    ctx.fillStyle = `rgb(${CREAM})`;
    ctx.fillText(city.name, point.x + (fits ? 13 : -13), point.y);
  }
}

function drawLights(ctx: CanvasRenderingContext2D, legs: readonly Leg[], seconds: number) {
  for (const leg of legs) {
    const head = leg.progress ?? (seconds * leg.speed + leg.offset) % (1 + TRAIL_LENGTH);
    const trail = leg.progress === undefined ? TRAIL_LENGTH : leg.progress;
    for (let step = TRAIL_STEPS; step >= 0; step -= 1) {
      const t = head - (trail * step) / TRAIL_STEPS;
      if (t < 0 || t > 1) continue;
      const strength = 1 - step / TRAIL_STEPS;
      dot(ctx, pointOnRoute(leg.from, leg.to, t), 1.5 + strength * 3.5, `rgba(${AMBER}, ${0.12 + strength * 0.75})`);
    }
    if (head > 1) continue;
    const point = pointOnRoute(leg.from, leg.to, Math.max(head, 0));
    const pulse = leg.progress === undefined ? 0 : (Math.sin(seconds * 2.4) + 1) * 7;
    dot(ctx, point, 14 + pulse, `rgba(${AMBER}, 0.2)`);
    dot(ctx, point, 5, "#fff3dc");
  }
}

interface RouteMapProps {
  readonly routes: readonly MapRoute[];
  readonly label: string;
  readonly className?: string;
}

/** Tunisia at night: every light is a truck on a published route. */
export function RouteMap({ routes, label, className }: RouteMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(routes);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const parsed = JSON.parse(key) as MapRoute[];
    const legs = toLegs(parsed);
    const labels = parsed.length === 1 ? new Set(parsed.flatMap((route) => [findCity(route.from)?.name ?? "", findCity(route.to)?.name ?? ""])) : LABELLED;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const land = document.createElement("canvas");
    let frame = 0;
    let visible = true;

    const paint = (seconds: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(land, 0, 0);
      const scale = canvas.width / MAP_WIDTH;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawLights(ctx, legs, seconds);
    };
    const loop = (time: number) => {
      paint(time / 1000);
      frame = visible && !still ? requestAnimationFrame(loop) : 0;
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = land.width = Math.max(Math.round(canvas.clientWidth * ratio), 1);
      canvas.height = land.height = Math.max(Math.round((canvas.width * MAP_HEIGHT) / MAP_WIDTH), 1);
      const landCtx = land.getContext("2d");
      const scale = canvas.width / MAP_WIDTH;
      landCtx?.setTransform(scale, 0, 0, scale, 0, 0);
      if (landCtx) drawLand(landCtx, legs, labels, getComputedStyle(canvas).fontFamily);
      paint(still ? 6 : performance.now() / 1000);
    };

    const sizes = new ResizeObserver(resize);
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    sizes.observe(canvas);
    views.observe(canvas);
    document.fonts.ready.then(resize, resize);

    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
    };
  }, [key]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className={`figures block w-full ${className ?? ""}`}
      style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}
    />
  );
}
