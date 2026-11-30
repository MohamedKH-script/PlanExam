import { describe, it, expect } from "vitest";
import { daysUntilExam, priorityScore } from "@/lib/engine/priority";
import type { Subject } from "@/lib/engine/types";

const TODAY = new Date("2026-12-01");

function makeSubject(overrides: Partial<Subject> = {}): Subject {
    return {
        id: "s1",
        name: "Test subject",
        coefficient: 3,
        difficulty: 3,
        examDate: new Date("2026-12-11"),
        ...overrides,
    };
}

describe("daysUntilExam", () => {
    it("returns 0 when the exam is today", () => {
        expect(daysUntilExam(new Date("2026-12-01"), TODAY)).toBe(0);
    });

    it("counts calendar days", () => {
        expect(daysUntilExam(new Date("2026-12-11"), TODAY)).toBe(10);
    });

    it("ignores the time of day", () => {
        const lateToday = new Date("2026-12-01T23:30:00Z");
        expect(daysUntilExam(new Date("2026-12-02"), lateToday)).toBe(1);
    });

    it("is negative when the exam has passed", () => {
        expect(daysUntilExam(new Date("2026-11-28"), TODAY)).toBe(-3);
    });
});

describe("priorityScore", () => {
    it("applies coefficient × difficulty ÷ days left", () => {
        const subject = makeSubject({ coefficient: 4, difficulty: 4, examDate: new Date("2026-12-11") });
        expect(priorityScore(subject, TODAY)).toBeCloseTo(1.6); // 16 ÷ 10
    });

    it("gives a higher score to a closer exam", () => {
        const near = makeSubject({ examDate: new Date("2026-12-06") });
        const far = makeSubject({ examDate: new Date("2026-12-21") });
        expect(priorityScore(near, TODAY)).toBeGreaterThan(priorityScore(far, TODAY));
    });

    it("gives a higher score to a higher coefficient", () => {
        const heavy = makeSubject({ coefficient: 5 });
        const light = makeSubject({ coefficient: 1 });
        expect(priorityScore(heavy, TODAY)).toBeGreaterThan(priorityScore(light, TODAY));
    });

    it("gives a higher score to a harder subject", () => {
        const hard = makeSubject({ difficulty: 5 });
        const easy = makeSubject({ difficulty: 1 });
        expect(priorityScore(hard, TODAY)).toBeGreaterThan(priorityScore(easy, TODAY));
    });

    it("stays finite when the exam is today", () => {
        const subject = makeSubject({ examDate: TODAY });
        expect(priorityScore(subject, TODAY)).toBe(9); // 3 × 3 ÷ 1
    });

    it("is 0 once the exam has passed", () => {
        const subject = makeSubject({ examDate: new Date("2026-11-28") });
        expect(priorityScore(subject, TODAY)).toBe(0);
    });

    it("ranks the demo subjects from highest to lowest priority", () => {
        const subjects = [
            makeSubject({ id: "1", name: "Java Programming", coefficient: 4, difficulty: 4, examDate: new Date("2026-12-17") }),
            makeSubject({ id: "2", name: "Databases", coefficient: 3, difficulty: 3, examDate: new Date("2026-12-20") }),
            makeSubject({ id: "3", name: "Statistics", coefficient: 2, difficulty: 5, examDate: new Date("2026-12-24") }),
            makeSubject({ id: "4", name: "Networking", coefficient: 3, difficulty: 2, examDate: new Date("2026-12-28") }),
        ];

        const ranked = [...subjects]
            .sort((a, b) => priorityScore(b, TODAY) - priorityScore(a, TODAY))
            .map((s) => s.name);

        expect(ranked).toEqual(["Java Programming", "Databases", "Statistics", "Networking"]);
    });
});