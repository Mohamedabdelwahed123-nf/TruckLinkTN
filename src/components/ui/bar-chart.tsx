import type { DayCount } from "@/core/domain/activity";
import { formatDay } from "@/lib/format";

/** One series, one hue. Every bar has its value on hover and focus, and for screen readers. */
export function BarChart({ days, unit }: Readonly<{ days: readonly DayCount[]; unit: string }>) {
  const max = Math.max(...days.map(({ count }) => count), 1);
  return (
    <div>
      <ol className="flex h-44 items-end gap-0.5 border-b border-line-strong">
        {days.map(({ day, count }) => (
          <li key={day.toISOString()} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center">
            <span className="sr-only">
              {formatDay(day)} : {count} {unit}
            </span>
            <span
              aria-hidden
              className="w-full max-w-6 rounded-t-sm bg-amber transition-colors group-hover:bg-cream group-focus:bg-cream"
              style={{ height: `${(count / max) * 82}%` }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-field border bg-raised px-2.5 py-1 text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100 group-last:right-0 group-first:left-0"
            >
              {formatDay(day)} : {count}
            </span>
          </li>
        ))}
      </ol>
      <p aria-hidden className="mt-2 flex justify-between text-xs text-soft">
        <span>{formatDay(days[0].day)}</span>
        <span>
          maximum {max} {unit}
        </span>
        <span>aujourd&apos;hui</span>
      </p>
    </div>
  );
}
