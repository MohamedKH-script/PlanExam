import { describe, it, expect } from "vitest";
import { describeAvailability } from "@/lib/analysis/display";

describe("describeAvailability", () => {
    it("groups slots by day, in day then time order", () => {
        expect(
            describeAvailability([
                { dayOfWeek: 1, startMinutes: 840, endMinutes: 1080 },
                { dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 },
                { dayOfWeek: 1, startMinutes: 360, endMinutes: 480 },
            ]),
        ).toEqual([
            { day: 0, dayName: "Monday", ranges: ["18:00–22:00"] },
            { day: 1, dayName: "Tuesday", ranges: ["06:00–08:00", "14:00–18:00"] },
        ]);
    });

    it("returns nothing for no slots", () => {
        expect(describeAvailability([])).toEqual([]);
    });
});