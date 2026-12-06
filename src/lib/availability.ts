export type SlotDTO = {
    dayOfWeek: number; // 0 = Monday ... 6 = Sunday, like the engine
    startMinutes: number; // minutes after midnight
    endMinutes: number;
};

export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const DAY_NAMES = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
] as const;

export const FIRST_HOUR = 6;
export const LAST_HOUR = 24; // end of the last row (23:00 to 24:00)
export const HOURS = Array.from(
    { length: LAST_HOUR - FIRST_HOUR },
    (_, i) => FIRST_HOUR + i,
);

export function cellKey(day: number, hour: number): string {
    return `${day}-${hour}`;
}

export function formatHour(hour: number): string {
    return `${String(hour).padStart(2, "0")}:00`;
}

export function slotsToCells(slots: SlotDTO[]): Set<string> {
    const cells = new Set<string>();
    for (const slot of slots) {
        for (const hour of HOURS) {
            if (slot.startMinutes <= hour * 60 && slot.endMinutes >= (hour + 1) * 60) {
                cells.add(cellKey(slot.dayOfWeek, hour));
            }
        }
    }
    return cells;
}

export function cellsToSlots(cells: ReadonlySet<string>): SlotDTO[] {
    const slots: SlotDTO[] = [];
    for (let day = 0; day < 7; day++) {
        let runStart: number | null = null;
        for (const hour of [...HOURS, LAST_HOUR]) {
            const on = hour < LAST_HOUR && cells.has(cellKey(day, hour));
            if (on && runStart === null) runStart = hour;
            if (!on && runStart !== null) {
                slots.push({
                    dayOfWeek: day,
                    startMinutes: runStart * 60,
                    endMinutes: hour * 60,
                });
                runStart = null;
            }
        }
    }
    return slots;
}

export function isDayFull(cells: ReadonlySet<string>, day: number): boolean {
    return HOURS.every((hour) => cells.has(cellKey(day, hour)));
}

// 1080 -> "18:00", 1440 -> "24:00"
export function formatMinutes(minutes: number): string {
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}