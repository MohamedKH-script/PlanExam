import type { DayCount } from "@/lib/admin";
import { formatDayHeading } from "@/lib/calendar";

/** Bars drawn with plain elements. The numbers are always visible, so color is not the only signal. */
export function SignupsChart({ days }: { days: DayCount[] }) {
    const max = Math.max(1, ...days.map((day) => day.count));

    return (
        <ol className="flex gap-1.5" aria-label={`Signups per day, last ${days.length} days`}>
            {days.map((day) => (
                <li key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span className="text-[11px] tabular-nums text-ink-secondary">{day.count}</span>
                    <div className="flex h-28 w-full items-end">
            <span
                aria-hidden="true"
                className="w-full rounded-t-md bg-teal-deep"
                style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count > 0 ? 4 : 2 }}
            />
                    </div>
                    <span aria-hidden="true" className="text-[10px] tabular-nums text-ink-secondary">
            {Number(day.date.slice(8))}
          </span>
                    <span className="sr-only">
            {formatDayHeading(day.date)}: {day.count} {day.count === 1 ? "signup" : "signups"}
          </span>
                </li>
            ))}
        </ol>
    );
}