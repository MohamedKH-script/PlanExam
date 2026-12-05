import { describe, it, expect } from "vitest";
import { toSessionDTO } from "@/lib/plan";

const row = {
    id: "s1",
    subjectId: "sub1",
    start: new Date("2026-12-07T18:00:00Z"),
    end: new Date("2026-12-07T20:00:00Z"),
    status: "PLANNED" as const,
    subject: { name: "Java Programming", color: "#1F6F8B" },
};

describe("toSessionDTO", () => {
    it("turns dates into ISO strings", () => {
        const dto = toSessionDTO(row);
        expect(dto.start).toBe("2026-12-07T18:00:00.000Z");
        expect(dto.end).toBe("2026-12-07T20:00:00.000Z");
    });

    it("brings the subject's name and color along", () => {
        const dto = toSessionDTO(row);
        expect(dto.subjectName).toBe("Java Programming");
        expect(dto.color).toBe("#1F6F8B");
    });

    it("keeps the ids and the status", () => {
        expect(toSessionDTO({ ...row, status: "MISSED" })).toMatchObject({ id: "s1", subjectId: "sub1", status: "MISSED" });
    });

    it("does not leak anything else", () => {
        const dto = toSessionDTO({ ...row, planId: "p1", userId: "u1" } as never);
        expect(Object.keys(dto).sort()).toEqual(["color", "end", "id", "start", "status", "subjectId", "subjectName"]);
    });
});
