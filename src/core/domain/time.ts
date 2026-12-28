/** Tunisia stays on UTC+1 all year. */
const TUNIS_OFFSET = "+01:00";
const TUNIS_OFFSET_MS = 3_600_000;
const MS_PER_DAY = 86_400_000;
const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const NO_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/** Date inputs carry no time zone: without this, the server's own zone would be assumed. */
export function withTunisZone(value: unknown): unknown {
  if (typeof value !== "string") return value;
  if (DAY_ONLY.test(value)) return `${value}T00:00${TUNIS_OFFSET}`;
  return NO_ZONE.test(value) ? `${value}${TUNIS_OFFSET}` : value;
}

export function startOfTunisDay(now: Date = new Date()): Date {
  return new Date(Math.floor((now.getTime() + TUNIS_OFFSET_MS) / MS_PER_DAY) * MS_PER_DAY - TUNIS_OFFSET_MS);
}

/** Value for the `min` of a date input: YYYY-MM-DD in Tunisia. */
export const tunisToday = (now: Date = new Date()): string => new Date(now.getTime() + TUNIS_OFFSET_MS).toISOString().slice(0, 10);
