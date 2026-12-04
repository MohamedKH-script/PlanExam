import { describe, it, expect } from "vitest";
import {
    countdownLabel,
    daysUntil,
    difficultyLabel,
    formatExamDate,
    toSubjectDTO,
} from "@/lib/subjects";

describe("daysUntil", () => {
    it("counts whole UTC days, ignoring the time of day", () => {
        const now = new Date("2026-12-04T22:30:00Z");
        expect(daysUntil("2026-12-17T00:00:00.000Z", now)).toBe(13);
        expect(daysUntil("2026-12-04T00:00:00.000Z", now)).toBe(0);
        expect(daysUntil("2026-12-01T00:00:00.000Z", now)).toBe(-3);
    });
});

describe("countdownLabel", () => {
    it("words the countdown", () => {
        expect(countdownLabel(-1)).toBe("Exam passed");
        expect(countdownLabel(0)).toBe("Today");
        expect(countdownLabel(1)).toBe("Tomorrow");
        expect(countdownLabel(13)).toBe("In 13 days");
    });
});

describe("difficultyLabel", () => {
    it("names each level", () => {
        expect(difficultyLabel(1)).toBe("Very easy");
        expect(difficultyLabel(3)).toBe("Medium");
        expect(difficultyLabel(5)).toBe("Very hard");
    });
});

describe("formatExamDate", () => {
    it("formats in UTC so the day never shifts", () => {
        expect(formatExamDate("2026-12-17T00:00:00.000Z")).toBe("17 Dec 2026");
    });
});
describe("toSubjectDTO", () => {
    it("turns the exam date into an ISO string and keeps the rest", () => {
        const dto = toSubjectDTO({
            id: "s1",
            name: "Maths",
            color: "#1F6F8B",
            coefficient: 4,
            difficulty: 4,
            examDate: new Date("2026-12-17T00:00:00.000Z"),
        });
        expect(dto).toEqual({
            id: "s1",
            name: "Maths",
            color: "#1F6F8B",
            coefficient: 4,
            difficulty: 4,
            examDate: "2026-12-17T00:00:00.000Z",
        });
    });
});