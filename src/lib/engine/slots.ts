import type {AvailabilitySlot , TimeWindow} from "./types.ts";
const MIN_BLOCK_MINUTES= 60;
const MAX_BLOCK_MINUTES= 120;
const MS_PER_MINUTE= 60*1000;
const MS_PER_DAY= 24 * 60 * MS_PER_MINUTE;

function utcMidnight(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function mergeSlots(slots: AvailabilitySlot[]): AvailabilitySlot[] {
    const sorted = [...slots].sort((a, b) => a.startMinutes - b.startMinutes);
    const merged: AvailabilitySlot[] = [];

    for (const slot of sorted) {
        const last = merged[merged.length - 1];
        if (last && slot.startMinutes <= last.endMinutes) {
            last.endMinutes = Math.max(last.endMinutes, slot.endMinutes);
        } else {
            merged.push({ ...slot }); // copy, so the input is never modified
        }
    }
    return merged;
}

export function buildWindows(
    availability: AvailabilitySlot[],
    firstDay: Date,
    lastDay: Date,
): TimeWindow[] {
    const windows: TimeWindow[] = []; // windows has all the available Days

    for (let day = utcMidnight(firstDay); day <= utcMidnight(lastDay); day += MS_PER_DAY) {
        // JavaScript: Sunday = 0. Ours: Monday = 0 ... Sunday = 6.
        const dayOfWeek = (new Date(day).getUTCDay() + 6) % 7;
        const todaysSlots = availability.filter((slot) => slot.dayOfWeek === dayOfWeek);

        for (const slot of mergeSlots(todaysSlots)) {
            windows.push({
                start: new Date(day + slot.startMinutes * MS_PER_MINUTE),
                end: new Date(day + slot.endMinutes * MS_PER_MINUTE),
            });
        }
    }
    return windows;
}

export function splitIntoBlocks(window: TimeWindow): TimeWindow[] {
    const blocks: TimeWindow[] = [];
    const end = window.end.getTime();
    let cursor = window.start.getTime();

    while (true) {
        const remaining = (end - cursor) / MS_PER_MINUTE;
        if (remaining < MIN_BLOCK_MINUTES) break;

        const length = Math.min(remaining, MAX_BLOCK_MINUTES);
        const next = cursor + length * MS_PER_MINUTE;
        blocks.push({ start: new Date(cursor), end: new Date(next) });
        cursor = next;
    }
    return blocks;
}