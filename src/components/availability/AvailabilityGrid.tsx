"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { putJson } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
    DAY_LABELS,
    DAY_NAMES,
    HOURS,
    cellKey,
    cellsToSlots,
    formatHour,
    isDayFull,
    slotsToCells,
    type SlotDTO,
} from "@/lib/availability";

const signature = (cells: ReadonlySet<string>) =>
    JSON.stringify(cellsToSlots(cells));

export function AvailabilityGrid({ initialSlots }: { initialSlots: SlotDTO[] }) {
    const router = useRouter();
    const [cells, setCells] = useState(() => slotsToCells(initialSlots));
    const [saved, setSaved] = useState(() => signature(slotsToCells(initialSlots)));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [justSaved, setJustSaved] = useState(false);

    const dirty = signature(cells) !== saved;

    function change(update: (next: Set<string>) => void) {
        setCells((previous) => {
            const next = new Set(previous);
            update(next);
            return next;
        });
        setJustSaved(false);
        setError(null);
    }

    function toggleCell(day: number, hour: number) {
        change((next) => {
            const key = cellKey(day, hour);
            if (next.has(key)) next.delete(key);
            else next.add(key);
        });
    }

    function toggleDay(day: number) {
        change((next) => {
            const full = HOURS.every((hour) => next.has(cellKey(day, hour)));
            for (const hour of HOURS) {
                const key = cellKey(day, hour);
                if (full) next.delete(key);
                else next.add(key);
            }
        });
    }

    async function save() {
        setSaving(true);
        setError(null);
        setJustSaved(false);

        const result = await putJson("/api/availabilities", {
            slots: cellsToSlots(cells),
        });
        setSaving(false);

        if (result.ok) {
            setSaved(signature(cells));
            setJustSaved(true);
            router.refresh();
            return;
        }
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        setError(
            result.status === 0
                ? "Can't reach the server. Check your connection."
                : "Couldn't save your availability. Please try again.",
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="frosted-card p-3 sm:p-6">
                <div className="overflow-x-auto">
                    <div
                        role="group"
                        aria-label="Weekly availability, one button per hour"
                        className="grid min-w-[19rem] gap-1"
                        style={{
                            gridTemplateColumns: "2.75rem repeat(7, minmax(2.25rem, 1fr))",
                        }}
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

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink-secondary">
                    {cells.size} {cells.size === 1 ? "hour" : "hours"} selected per week
                </p>
                <div className="flex gap-2">
                    <Button
                        variant="frosted"
                        disabled={cells.size === 0 || saving}
                        onClick={() => change((next) => next.clear())}
                    >
                        Clear all
                    </Button>
                    <Button onClick={save} loading={saving} disabled={!dirty}>
                        Save availability
                    </Button>
                </div>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                    {error}
                </p>
            )}
            {justSaved && (
                <p
                    role="status"
                    className="rounded-2xl bg-chip px-4 py-3 text-sm font-medium text-teal-deep"
                >
                    Availability saved.
                </p>
            )}
        </div>
    );
}