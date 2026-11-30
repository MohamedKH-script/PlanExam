import { describe, it, expect } from "vitest";
import { buildWindows, splitIntoBlocks } from "@/lib/engine/slots";
import type { AvailabilitySlot, TimeWindow } from "@/lib/engine/types";

const hm = (hours: number, minutes = 0) => hours * 60 + minutes;

function windowOf(start: string, end: string): TimeWindow {
    return { start: new Date(start), end: new Date(end) };
}

function lengthInMinutes(w: TimeWindow): number {
    return (w.end.getTime() - w.start.getTime()) / 60000;
}

// Dec 7, 2026 is a Monday.
const MONDAY = new Date("2026-12-07");
const SUNDAY = new Date("2026-12-13");

describe("splitIntoBlocks", () => {
    it("cuts 180 minutes into 120 + 60", () => {
        const blocks = splitIntoBlocks(windowOf("2026-12-07T18:00:00Z", "2026-12-07T21:00:00Z"));
        expect(blocks.map(lengthInMinutes)).toEqual([120, 60]);
        expect(blocks[1].start.toISOString()).toBe("2026-12-07T20:00:00.000Z");
    });

    it("keeps a 90-minute window as one block", () => {
        const blocks = splitIntoBlocks(windowOf("2026-12-07T18:00:00Z", "2026-12-07T19:30:00Z"));
        expect(blocks.map(lengthInMinutes)).toEqual([90]);
    });

    it("gives no block for 45 minutes", () => {
        expect(splitIntoBlocks(windowOf("2026-12-07T18:00:00Z", "2026-12-07T18:45:00Z"))).toEqual([]);
    });

    it("drops a leftover shorter than 1 hour", () => {
        const blocks = splitIntoBlocks(windowOf("2026-12-07T18:00:00Z", "2026-12-07T20:30:00Z"));
        expect(blocks.map(lengthInMinutes)).toEqual([120]);
    });

    it("keeps every block between 60 and 120 minutes", () => {
        for (const minutes of [60, 75, 119, 121, 180, 185, 240, 300]) {
            const start = new Date("2026-12-07T08:00:00Z");
            const end = new Date(start.getTime() + minutes * 60000);
            for (const block of splitIntoBlocks({ start: start, end: end })) {
                expect(lengthInMinutes(block)).toBeGreaterThanOrEqual(60);
                expect(lengthInMinutes(block)).toBeLessThanOrEqual(120);
            }
        }
    });

    it("produces consecutive blocks that never overlap", () => {
        const blocks = splitIntoBlocks(windowOf("2026-12-07T08:00:00Z", "2026-12-07T13:00:00Z"));
        for (let i = 1; i < blocks.length; i++) {
            expect(blocks[i].start.getTime()).toBe(blocks[i - 1].end.getTime());
        }
    });
});

describe("buildWindows", () => {
    it("places a Monday slot on Monday only", () => {
        const availability: AvailabilitySlot[] = [{ dayOfWeek: 0, startMinutes: hm(18), endMinutes: hm(20) }];
        const windows = buildWindows(availability, MONDAY, SUNDAY);
        expect(windows).toHaveLength(1);
        expect(windows[0].start.toISOString()).toBe("2026-12-07T18:00:00.000Z");
        expect(windows[0].end.toISOString()).toBe("2026-12-07T20:00:00.000Z");
    });

    it("places a Sunday slot (dayOfWeek 6) on a real Sunday", () => {
        const availability: AvailabilitySlot[] = [{ dayOfWeek: 6, startMinutes: hm(10), endMinutes: hm(12) }];
        const windows = buildWindows(availability, MONDAY, SUNDAY);
        expect(windows).toHaveLength(1);
        expect(windows[0].start.getUTCDay()).toBe(0); // JavaScript: 0 = Sunday
        expect(windows[0].start.toISOString()).toBe("2026-12-13T10:00:00.000Z");
    });

    it("returns nothing when the range does not include that weekday", () => {
        const availability: AvailabilitySlot[] = [{ dayOfWeek: 0, startMinutes: hm(18), endMinutes: hm(20) }];
        expect(buildWindows(availability, new Date("2026-12-08"), new Date("2026-12-09"))).toEqual([]);
    });

    it("merges overlapping slots of the same day", () => {
        const availability: AvailabilitySlot[] = [
            { dayOfWeek: 0, startMinutes: hm(18), endMinutes: hm(20) },
            { dayOfWeek: 0, startMinutes: hm(19), endMinutes: hm(21) },
        ];
        const windows = buildWindows(availability, MONDAY, MONDAY);
        expect(windows).toHaveLength(1);
        expect(windows[0].start.toISOString()).toBe("2026-12-07T18:00:00.000Z");
        expect(windows[0].end.toISOString()).toBe("2026-12-07T21:00:00.000Z");
    });

    it("merges touching slots into one window", () => {
        const availability: AvailabilitySlot[] = [
            { dayOfWeek: 0, startMinutes: hm(18), endMinutes: hm(19) },
            { dayOfWeek: 0, startMinutes: hm(19), endMinutes: hm(20) },
        ];
        const windows = buildWindows(availability, MONDAY, MONDAY);
        expect(windows).toHaveLength(1);
        expect(lengthInMinutes(windows[0])).toBe(120);
    });

    it("keeps separate slots separate", () => {
        const availability: AvailabilitySlot[] = [
            { dayOfWeek: 0, startMinutes: hm(14), endMinutes: hm(16) },
            { dayOfWeek: 0, startMinutes: hm(9), endMinutes: hm(11) },
        ];
        const windows = buildWindows(availability, MONDAY, MONDAY);
        expect(windows).toHaveLength(2);
        expect(windows[0].start.toISOString()).toBe("2026-12-07T09:00:00.000Z"); // sorted
    });

    it("returns windows in chronological order across days", () => {
        const availability: AvailabilitySlot[] = [
            { dayOfWeek: 1, startMinutes: hm(9), endMinutes: hm(11) },
            { dayOfWeek: 0, startMinutes: hm(9), endMinutes: hm(11) },
        ];
        const windows = buildWindows(availability, MONDAY, SUNDAY);
        expect(windows[0].start.getTime()).toBeLessThan(windows[1].start.getTime());
    });

    it("does not modify the availability it receives", () => {
        const availability: AvailabilitySlot[] = [
            { dayOfWeek: 0, startMinutes: hm(18), endMinutes: hm(20) },
            { dayOfWeek: 0, startMinutes: hm(19), endMinutes: hm(21) },
        ];
        const before = JSON.stringify(availability);
        buildWindows(availability, MONDAY, MONDAY);
        expect(JSON.stringify(availability)).toBe(before);
    });

    it("gives 3 blocks for the worked example", () => {
        const availability: AvailabilitySlot[] = [
            { dayOfWeek: 0, startMinutes: hm(18), endMinutes: hm(21) },     // Mon 18:00-21:00
            { dayOfWeek: 1, startMinutes: hm(18), endMinutes: hm(19, 30) }, // Tue 18:00-19:30
            { dayOfWeek: 2, startMinutes: hm(18), endMinutes: hm(18, 45) }, // Wed 18:00-18:45
        ];
        // First day Mon Dec 7, last day Tue Dec 8 (the day before the exam)
        const windows = buildWindows(availability, new Date("2026-12-07"), new Date("2026-12-08"));
        expect(windows.flatMap(splitIntoBlocks)).toHaveLength(3);
    });
});