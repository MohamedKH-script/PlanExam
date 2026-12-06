import { DAY_NAMES, formatMinutes } from "@/lib/availability";
import type { AnalyzedSlot } from "@/lib/analysis/schema";

export type DayAvailability = { day: number; dayName: string; ranges: string[] };

/** Groups slots by day for display: Monday first, ranges in time order. */
export function describeAvailability(slots: AnalyzedSlot[]): DayAvailability[] {
    const sorted = [...slots].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMinutes - b.startMinutes);

    const byDay = new Map<number, string[]>();
    for (const slot of sorted) {
        const ranges = byDay.get(slot.dayOfWeek) ?? [];
        ranges.push(`${formatMinutes(slot.startMinutes)}–${formatMinutes(slot.endMinutes)}`);
        byDay.set(slot.dayOfWeek, ranges);
    }

    return [...byDay.entries()].map(([day, ranges]) => ({ day, dayName: DAY_NAMES[day], ranges }));
}