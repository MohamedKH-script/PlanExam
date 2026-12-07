import { describe, it, expect } from "vitest";
import {bucketByDay, percentOf, successRate, toAdminUserDTO, usersHref} from "@/lib/admin";

describe("bucketByDay", () => {
    it("returns one entry per day, oldest first, ending today", () => {
        expect(bucketByDay([], "2026-12-10", 3)).toEqual([
            { date: "2026-12-08", count: 0 },
            { date: "2026-12-09", count: 0 },
            { date: "2026-12-10", count: 0 },
        ]);
    });

    it("counts dates per UTC day and ignores dates outside the window", () => {
        const dates = [
            new Date("2026-12-10T23:59:59Z"),
            new Date("2026-12-10T00:00:00Z"),
            new Date("2026-12-09T12:00:00Z"),
            new Date("2026-12-01T12:00:00Z"), // too old
            new Date("2026-12-11T00:00:00Z"), // in the future
        ];
        expect(bucketByDay(dates, "2026-12-10", 3).map((d) => d.count)).toEqual([0, 1, 2]);
    });

    it("crosses month and year ends", () => {
        expect(bucketByDay([], "2027-01-02", 4).map((d) => d.date)).toEqual([
            "2026-12-30",
            "2026-12-31",
            "2027-01-01",
            "2027-01-02",
        ]);
    });
});

describe("successRate", () => {
    it("rounds to a whole percent", () => {
        expect(successRate(2, 1)).toBe(67);
        expect(successRate(9, 1)).toBe(90);
        expect(successRate(0, 3)).toBe(0);
    });

    it("is null when there are no analyses", () => {
        expect(successRate(0, 0)).toBeNull();
    });
});

describe("toAdminUserDTO", () => {
    it("flattens the row, with the date as an ISO string and the subject count", () => {
        expect(
            toAdminUserDTO({
                id: "u1",
                firstName: "Camille",
                lastName: "D",
                email: "c@x.com",
                role: "STUDENT",
                suspended: false,
                major: null,
                createdAt: new Date("2026-12-01T10:00:00.000Z"),
                _count: { subjects: 4 },
            }),
        ).toEqual({
            id: "u1",
            firstName: "Camille",
            lastName: "D",
            email: "c@x.com",
            role: "STUDENT",
            suspended: false,
            major: null,
            createdAt: "2026-12-01T10:00:00.000Z",
            subjectCount: 4,
        });
    });
});

describe("percentOf", () => {
    it("rounds to a whole percent", () => {
        expect(percentOf(1, 3)).toBe(33);
        expect(percentOf(2, 3)).toBe(67);
        expect(percentOf(5, 5)).toBe(100);
    });

    it("is 0 when there is no total", () => {
        expect(percentOf(0, 0)).toBe(0);
    });
});

describe("usersHref", () => {
    it("leaves defaults out of the URL", () => {
        expect(usersHref({})).toBe("/admin/users");
        expect(usersHref({ q: "", status: "all", page: 1 })).toBe("/admin/users");
    });

    it("keeps the search, the status and the page, and encodes the text", () => {
        expect(usersHref({ q: "ada lovelace", status: "suspended", page: 3 })).toBe(
            "/admin/users?q=ada+lovelace&status=suspended&page=3",
        );
        expect(usersHref({ q: "a&b" })).toBe("/admin/users?q=a%26b");
    });
});