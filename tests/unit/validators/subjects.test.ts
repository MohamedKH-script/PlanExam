import { describe, it, expect } from "vitest";
import { createSubjectSchema, updateSubjectSchema } from "@/lib/validators/subjects";

const valid = { name: "Maths", coefficient: 4, difficulty: 4, examDate: "2026-12-17" };

describe("createSubjectSchema", () => {
    it("accepts valid data and turns the date into a Date", () => {
        const result = createSubjectSchema.safeParse(valid);
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.examDate).toBeInstanceOf(Date);
            expect(result.data.examDate.toISOString()).toBe("2026-12-17T00:00:00.000Z");
            expect(result.data.color).toBeUndefined();
        }
    });

    it("rejects a difficulty outside 1-5", () => {
        expect(createSubjectSchema.safeParse({ ...valid, difficulty: 6 }).success).toBe(false);
        expect(createSubjectSchema.safeParse({ ...valid, difficulty: 0 }).success).toBe(false);
    });

    it("rejects a coefficient below 1 or not whole", () => {
        expect(createSubjectSchema.safeParse({ ...valid, coefficient: 0 }).success).toBe(false);
        expect(createSubjectSchema.safeParse({ ...valid, coefficient: 2.5 }).success).toBe(false);
    });

    it("rejects a bad color and an invalid date", () => {
        expect(createSubjectSchema.safeParse({ ...valid, color: "teal" }).success).toBe(false);
        expect(createSubjectSchema.safeParse({ ...valid, examDate: "not a date" }).success).toBe(false);
    });

    it("rejects an empty name", () => {
        expect(createSubjectSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    });
});

describe("updateSubjectSchema", () => {
    it("accepts a partial update", () => {
        expect(updateSubjectSchema.safeParse({ difficulty: 3 }).success).toBe(true);
    });

    it("rejects an empty update", () => {
        expect(updateSubjectSchema.safeParse({}).success).toBe(false);
    });
});