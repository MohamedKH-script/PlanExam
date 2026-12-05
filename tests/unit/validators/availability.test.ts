import { describe, it, expect } from "vitest";
import { availabilitySchema } from "@/lib/validators/availability";

const slot = { dayOfWeek: 0, startMinutes: 18 * 60, endMinutes: 20 * 60 };

describe("availabilitySchema", () => {
    it("accepts valid slots and an empty list", () => {
        expect(availabilitySchema.safeParse({ slots: [slot] }).success).toBe(true);
        expect(availabilitySchema.safeParse({ slots: [] }).success).toBe(true);
    });

    it("rejects a day outside 0-6", () => {
        expect(availabilitySchema.safeParse({ slots: [{ ...slot, dayOfWeek: 7 }] }).success).toBe(false);
    });

    it("rejects an end before or equal to the start", () => {
        expect(availabilitySchema.safeParse({ slots: [{ ...slot, endMinutes: 18 * 60 }] }).success).toBe(false);
        expect(availabilitySchema.safeParse({ slots: [{ ...slot, endMinutes: 17 * 60 }] }).success).toBe(false);
    });

    it("rejects a slot shorter than 60 minutes", () => {
        expect(availabilitySchema.safeParse({ slots: [{ ...slot, endMinutes: 18 * 60 + 30 }] }).success).toBe(false);
    });

    it("rejects a missing slots field", () => {
        expect(availabilitySchema.safeParse({}).success).toBe(false);
    });
});