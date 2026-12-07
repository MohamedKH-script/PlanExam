import { describe, it, expect } from "vitest";
import { listUsersQuerySchema, setSuspendedSchema } from "@/lib/validators/admin";

describe("listUsersQuerySchema", () => {
    it("uses defaults when nothing is given", () => {
        expect(listUsersQuerySchema.parse({})).toEqual({ q: undefined, status: "all", page: 1 });
    });

    it("reads valid values, converting the page to a number", () => {
        expect(listUsersQuerySchema.parse({ q: "  cam ", status: "suspended", page: "3" })).toEqual({
            q: "cam",
            status: "suspended",
            page: 3,
        });
    });

    it("falls back to defaults for junk instead of failing", () => {
        expect(listUsersQuerySchema.parse({ status: "banana", page: "-2" })).toMatchObject({ status: "all", page: 1 });
        expect(listUsersQuerySchema.parse({ page: "abc" })).toMatchObject({ page: 1 });
        expect(listUsersQuerySchema.parse({ page: "1.5" })).toMatchObject({ page: 1 });
        expect(listUsersQuerySchema.parse({ q: "x".repeat(101) }).q).toBeUndefined();
    });
});

describe("setSuspendedSchema", () => {
    it("requires a real boolean", () => {
        expect(setSuspendedSchema.safeParse({ suspended: true }).success).toBe(true);
        expect(setSuspendedSchema.safeParse({ suspended: false }).success).toBe(true);
        expect(setSuspendedSchema.safeParse({ suspended: "yes" }).success).toBe(false);
        expect(setSuspendedSchema.safeParse({}).success).toBe(false);
    });
});