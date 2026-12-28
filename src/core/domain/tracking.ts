import { estimateTrip, findCity } from "./geo";

export type TripStatus = "AVAILABLE" | "FULL" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type TrackingPhase = "WAITING" | "MOVING" | "ARRIVING" | "DELIVERED";

export interface Position {
  readonly lat: number;
  readonly lng: number;
}

export interface Tracking {
  readonly from: Position;
  readonly to: Position;
  readonly position: Position;
  /** From 0 (departure) to 1 (delivered). */
  readonly progress: number;
  readonly phase: TrackingPhase;
  readonly etaMinutes: number | null;
  readonly distanceKm: number;
}

interface TrackingInput {
  readonly from: string;
  readonly to: string;
  readonly status: TripStatus;
  readonly startedAt: Date | null;
  readonly now: Date;
}

/** Only the driver can declare a delivery, so an estimate stops just short of it. */
const MAX_ESTIMATED_PROGRESS = 0.98;
const MS_PER_MINUTE = 60_000;

/** Estimates where the truck is from its start time; there is no GPS feed. */
export function computeTracking({ from, to, status, startedAt, now }: TrackingInput): Tracking | null {
  const start = findCity(from);
  const end = findCity(to);
  const estimate = estimateTrip(from, to);
  if (!start || !end || !estimate) return null;

  const totalMinutes = Math.max(estimate.durationHours * 60, 1);
  const elapsedMinutes = startedAt ? Math.max((now.getTime() - startedAt.getTime()) / MS_PER_MINUTE, 0) : 0;
  const { progress, phase } = locate(status, elapsedMinutes / totalMinutes);

  const etaByPhase: Record<TrackingPhase, number | null> = {
    WAITING: null,
    MOVING: Math.ceil(totalMinutes - elapsedMinutes),
    ARRIVING: 5,
    DELIVERED: 0,
  };

  return {
    from: { lat: start.lat, lng: start.lng },
    to: { lat: end.lat, lng: end.lng },
    position: {
      lat: start.lat + (end.lat - start.lat) * progress,
      lng: start.lng + (end.lng - start.lng) * progress,
    },
    progress,
    phase,
    etaMinutes: etaByPhase[phase],
    distanceKm: estimate.distanceKm,
  };
}

function locate(status: TripStatus, ratio: number): { progress: number; phase: TrackingPhase } {
  if (status === "COMPLETED") return { progress: 1, phase: "DELIVERED" };
  if (status !== "IN_PROGRESS") return { progress: 0, phase: "WAITING" };
  if (ratio >= MAX_ESTIMATED_PROGRESS) return { progress: MAX_ESTIMATED_PROGRESS, phase: "ARRIVING" };
  return { progress: ratio, phase: "MOVING" };
}
