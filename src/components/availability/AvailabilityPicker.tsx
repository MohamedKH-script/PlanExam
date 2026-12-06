"use client";

import { Fragment } from "react";
import { cn } from "@/lib/cn";
import {
    DAY_LABELS,
    DAY_NAMES,
    HOURS,
    cellKey,
    formatHour,
    isDayFull,
} from "@/lib/availability";

type Props = {
    cells: ReadonlySet<string>;
    onChangeAction: (next: Set<string>) => void;
};

/** The weekly hour grid as a controlled input: the parent owns the selection. */
export function AvailabilityPicker({ cells, onChangeAction }: Props) {
    function toggleCell(day: number, hour: number) {
        const next = new Set(cells);
        const key = cellKey(day, hour);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        onChangeAction(next);
    }

    function toggleDay(day: number) {
        const next = new Set(cells);
        const full = isDayFull(cells, day);
        for (const hour of HOURS) {
            const key = cellKey(day, hour);
            if (full) next.delete(key);
            else next.add(key);
        }
        onChangeAction(next);
    }

    return (
        <div className="frosted-card p-3 sm:p-6">
            <div className="overflow-x-auto">
                <div
                    role="group"
                    aria-label="Weekly availability, one button per hour"
                    className="grid min-w-76 gap-1"
                    style={{ gridTemplateColumns: "2.75rem repeat(7, minmax(2.25rem, 1fr))" }}
                >
                    <div aria-hidden="true" />
                    {DAY_LABELS.map((label, day) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => toggleDay(day)}
                            aria-label={`${isDayFull(cells, day) ? "Clear" : "Select"} all of ${DAY_NAMES[day]}`}
                            className="min-h-9 rounded-xl text-xs font-semibold uppercase tracking-wide text-ink-secondary hover:bg-white/70"
                        >
                            {label}
                        </button>
                    ))}

                    {HOURS.map((hour) => (
                        <Fragment key={hour}>
                            <div className="flex items-center justify-end pr-1.5 text-xs tabular-nums text-ink-secondary">
                                {formatHour(hour)}
                            </div>
                            {DAY_LABELS.map((label, day) => {
                                const on = cells.has(cellKey(day, hour));
                                return (
                                    <button
                                        key={label}
                                        type="button"
                                        aria-pressed={on}
                                        aria-label={`${DAY_NAMES[day]} ${formatHour(hour)} to ${formatHour(hour + 1)}`}
                                        onClick={() => toggleCell(day, hour)}
                                        className={cn(
                                            "flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors",
                                            on
                                                ? "border-teal-deep bg-teal-deep text-white hover:bg-teal-deep"
                                                : "border-white bg-white/70 hover:bg-white/95",
                                        )}
                                    >
                                        {on ? "✓" : ""}
                                    </button>
                                );
                            })}
                        </Fragment>
                    ))}
                </div>
            </div>
        </div>
    );
}