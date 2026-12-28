import { startOfTunisDay } from "./time";

const MS_PER_DAY = 86_400_000;

export interface DayCount {
  readonly day: Date;
  readonly count: number;
}

/** Number of events per day over the last `days` days, today last. */
export function countPerDay(dates: readonly Date[], days: number, now: Date = new Date()): DayCount[] {
  const today = startOfTunisDay(now).getTime();
  return Array.from({ length: days }, (_, index) => {
    const start = today - (days - 1 - index) * MS_PER_DAY;
    const count = dates.filter((date) => date.getTime() >= start && date.getTime() < start + MS_PER_DAY).length;
    return { day: new Date(start), count };
  });
}
