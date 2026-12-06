import { describe, it, expect } from "vitest";
import { updateSessionSchema } from "@/lib/validators/sessions";

describe("updateSessionSchema", () => {
    it("accepts the three statuses", () => {
        for (const status of ["PLANNED", "DONE", "MISSED"]) {
            expect(updateSessionSchema.safeParse({ status }).success).toBe(true);
        }
    });

    it("rejects an unknown or missing status", () => {
        expect(updateSessionSchema.safeParse({ status: "FINISHED" }).success).toBe(false);
        expect(updateSessionSchema.safeParse({}).success).toBe(false);
    });
});