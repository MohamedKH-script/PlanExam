import { describe, it, expect } from "vitest";
import {
    HOURS,
    cellKey,
    cellsToSlots,
    isDayFull,
    slotsToCells,
    formatMinutes,
} from "@/lib/availability";
import { availabilitySchema } from "@/lib/validators/availability";

const cells = (...keys: Array<[number, number]>) =>
    new Set(keys.map(([day, hour]) => cellKey(day, hour)));

describe("cellsToSlots", () => {
    it("merges consecutive hours into one slot", () => {
        expect(cellsToSlots(cells([0, 18], [0, 19], [0, 20]))).toEqual([
            { dayOfWeek: 0, startMinutes: 1080, endMinutes: 1260 },
        ]);
    });

    it("keeps a gap between hours as two slots", () => {
        expect(cellsToSlots(cells([2, 10], [2, 12]))).toEqual([
            { dayOfWeek: 2, startMinutes: 600, endMinutes: 660 },
            { dayOfWeek: 2, startMinutes: 720, endMinutes: 780 },
        ]);
    });

    it("closes a slot that runs to midnight", () => {
        expect(cellsToSlots(cells([6, 22], [6, 23]))).toEqual([
            { dayOfWeek: 6, startMinutes: 1320, endMinutes: 1440 },
        ]);
    });

    it("returns nothing for an empty selection", () => {
        expect(cellsToSlots(new Set())).toEqual([]);
    });
});

describe("slotsToCells", () => {
    it("round-trips whole-hour slots", () => {
        const slots = [
            { dayOfWeek: 0, startMinutes: 1080, endMinutes: 1260 },
            { dayOfWeek: 5, startMinutes: 600, endMinutes: 720 },
        ];
        const result = slotsToCells(slots);
        expect(result.size).toBe(5);
        expect(cellsToSlots(result)).toEqual(slots);
    });

    it("only selects hours that are fully covered", () => {
        // 18:30-20:00 fully covers 19:00-20:00 only
        const result = slotsToCells([{ dayOfWeek: 0, startMinutes: 1110, endMinutes: 1200 }]);
        expect([...result]).toEqual([cellKey(0, 19)]);
    });
});

describe("isDayFull", () => {
    it("is true only when every hour of the day is selected", () => {
        const full = new Set(HOURS.map((h) => cellKey(3, h)));
        expect(isDayFull(full, 3)).toBe(true);
        full.delete(cellKey(3, 10));
        expect(isDayFull(full, 3)).toBe(false);
    });
});

describe("grid output vs the API validator", () => {
    it("always produces slots the API accepts, even in the worst case", () => {
        // every other hour, all week: the most slots the grid can make
        const worst = new Set<string>();
        for (let day = 0; day < 7; day++) {
            HOURS.forEach((h, i) => {
                if (i % 2 === 0) worst.add(cellKey(day, h));
            });
        }
        const result = availabilitySchema.safeParse({ slots: cellsToSlots(worst) });
        expect(result.success).toBe(true);
    });

    it("accepts a fully selected week", () => {
        const all = new Set<string>();
        for (let day = 0; day < 7; day++) HOURS.forEach((h) => all.add(cellKey(day, h)));
        expect(availabilitySchema.safeParse({ slots: cellsToSlots(all) }).success).toBe(true);
    });
    describe("formatMinutes", () => {
        it("formats minutes after midnight as HH:MM", () => {
            expect(formatMinutes(1080)).toBe("18:00");
            expect(formatMinutes(390)).toBe("06:30");
            expect(formatMinutes(0)).toBe("00:00");
            expect(formatMinutes(1440)).toBe("24:00");
        });
    });
});