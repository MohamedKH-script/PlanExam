import { describe, it, expect } from "vitest";
import { generatePlan } from "@/lib/engine/schedule";
import { daysUntilExam } from "@/lib/engine/priority";
import type { AvailabilitySlot, PlannedSession, Subject } from "@/lib/engine/types";

const TODAY = new Date("2026-12-01");
const hm = (hours: number, minutes = 0) => hours * 60 + minutes;

// Monday to Friday, 09:00-13:00 (two 2-hour blocks per weekday)
const WEEKDAYS: AvailabilitySlot[] = [0, 1, 2, 3, 4].map((day) => ({
    dayOfWeek: day,
    startMinutes: hm(9),
    endMinutes: hm(13),
}));

// Every day, 09:00-13:00
const EVERY_DAY: AvailabilitySlot[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    dayOfWeek: day,
    startMinutes: hm(9),
    endMinutes: hm(13),
}));

function makeSubject(overrides: Partial<Subject> = {}): Subject {
    return {
        id: "s1",
        name: "Test subject",
        coefficient: 3,
        difficulty: 3,
        examDate: new Date("2026-12-20"),
        ...overrides,
    };
}

function minutes(s: PlannedSession): number {
    return (s.end.getTime() - s.start.getTime()) / 60000;
}

function countFor(sessions: PlannedSession[], subjectId: string): number {
    return sessions.filter((s) => s.subjectId === subjectId).length;
}

describe("generatePlan: empty cases", () => {
    it("returns nothing without subjects", () => {
        expect(generatePlan({ subjects: [], availability: WEEKDAYS, today: TODAY })).toEqual([]);
    });

    it("returns nothing without availability", () => {
        expect(generatePlan({ subjects: [makeSubject()], availability: [], today: TODAY })).toEqual([]);
    });

    it("returns nothing when every exam has passed", () => {
        const subjects = [makeSubject({ examDate: new Date("2026-11-20") })];
        expect(generatePlan({ subjects, availability: WEEKDAYS, today: TODAY })).toEqual([]);
    });

    it("gives no session to a subject whose exam is tomorrow", () => {
        const subjects = [makeSubject({ examDate: new Date("2026-12-02") })];
        expect(generatePlan({ subjects, availability: EVERY_DAY, today: TODAY })).toEqual([]);
    });
});

describe("generatePlan: rules", () => {
    const subjects = [
        makeSubject({ id: "early", coefficient: 4, difficulty: 4, examDate: new Date("2026-12-10") }),
        makeSubject({ id: "late", coefficient: 3, difficulty: 2, examDate: new Date("2026-12-20") }),
    ];
    const plan = generatePlan({ subjects, availability: WEEKDAYS, today: TODAY });
    it("produces sessions", () => {
        expect(plan.length).toBeGreaterThan(0);
    });

    it("starts tomorrow, never today", () => {
        const tomorrow = new Date("2026-12-02T00:00:00Z").getTime();
        for (const s of plan) expect(s.start.getTime()).toBeGreaterThanOrEqual(tomorrow);
    });

    it("RG-01: never plans a subject on or after its exam day", () => {
        for (const s of plan) {
            const subject = subjects.find((x) => x.id === s.subjectId)!;
            expect(daysUntilExam(subject.examDate, s.start)).toBeGreaterThanOrEqual(1);
        }
    });

    it("RG-01: from the early exam day on, only the late subject remains", () => {
        const cutoff = new Date("2026-12-10T00:00:00Z").getTime();
        const afterEarly = plan.filter((s) => s.start.getTime() >= cutoff);
        expect(afterEarly.length).toBeGreaterThan(0);
        for (const s of afterEarly) expect(s.subjectId).toBe("late");
    });

    it("RG-01: every session lies inside the declared availability", () => {
        for (const s of plan) {
            const weekday = (s.start.getUTCDay() + 6) % 7; // Monday = 0
            const startMin = s.start.getUTCHours() * 60 + s.start.getUTCMinutes();
            const endMin = s.end.getUTCHours() * 60 + s.end.getUTCMinutes();
            expect(weekday).toBeLessThanOrEqual(4);
            expect(startMin).toBeGreaterThanOrEqual(hm(9));
            expect(endMin).toBeLessThanOrEqual(hm(13));
        }
    });

    it("RG-02: sessions never overlap", () => {
        for (let i = 1; i < plan.length; i++) {
            expect(plan[i - 1].end.getTime()).toBeLessThanOrEqual(plan[i].start.getTime());
        }
    });

    it("RG-04: every session lasts between 1 h and 2 h", () => {
        for (const s of plan) {
            expect(minutes(s)).toBeGreaterThanOrEqual(60);
            expect(minutes(s)).toBeLessThanOrEqual(120);
        }
    });

    it("is sorted chronologically", () => {
        for (let i = 1; i < plan.length; i++) {
            expect(plan[i].start.getTime()).toBeGreaterThanOrEqual(plan[i - 1].start.getTime());
        }
    });
});

describe("generatePlan: sharing time (RG-03)", () => {
    it("gives sessions in proportion to the priority scores (2 : 1)", () => {
        const subjects = [
            makeSubject({ id: "A", coefficient: 2, difficulty: 1, examDate: new Date("2026-12-31") }),
            makeSubject({ id: "B", coefficient: 1, difficulty: 1, examDate: new Date("2026-12-31") }),
        ];
        const plan = generatePlan({ subjects, availability: EVERY_DAY, today: TODAY });
        const a = countFor(plan, "A");
        const b = countFor(plan, "B");

        expect(a + b).toBe(plan.length);
        expect(Math.abs(a - 2 * b)).toBeLessThanOrEqual(3);
    });
    it("RG-05: caps a dominant subject at two sessions in a row", () => {
        const subjects = [
            makeSubject({ id: "A", coefficient: 3, difficulty: 1, examDate: new Date("2026-12-31") }),
            makeSubject({ id: "B", coefficient: 1, difficulty: 1, examDate: new Date("2026-12-31") }),
        ];
        const plan = generatePlan({ subjects, availability: EVERY_DAY, today: TODAY });

        for (let i = 2; i < plan.length; i++) {
            const threeInARow =
                plan[i].subjectId === plan[i - 1].subjectId && plan[i].subjectId === plan[i - 2].subjectId;
            expect(threeInARow).toBe(false);
        }
        expect(countFor(plan, "A")).toBeGreaterThan(countFor(plan, "B"));
    });

    it("gives more sessions to the subject with the higher priority", () => {
        const subjects = [
            makeSubject({ id: "hard", coefficient: 5, difficulty: 5, examDate: new Date("2026-12-25") }),
            makeSubject({ id: "easy", coefficient: 1, difficulty: 1, examDate: new Date("2026-12-25") }),
        ];
        const plan = generatePlan({ subjects, availability: EVERY_DAY, today: TODAY });
        expect(countFor(plan, "hard")).toBeGreaterThan(countFor(plan, "easy"));
    });

    it("still gives every eligible subject at least one session", () => {
        const subjects = [
            makeSubject({ id: "big", coefficient: 5, difficulty: 5, examDate: new Date("2026-12-25") }),
            makeSubject({ id: "small", coefficient: 1, difficulty: 1, examDate: new Date("2026-12-25") }),
        ];
        const plan = generatePlan({ subjects, availability: EVERY_DAY, today: TODAY });
        expect(countFor(plan, "small")).toBeGreaterThan(0);
    });
});

describe("generatePlan: reliability", () => {
    const subjects = [
        makeSubject({ id: "1", name: "Java Programming", coefficient: 4, difficulty: 4, examDate: new Date("2026-12-17") }),
        makeSubject({ id: "2", name: "Databases", coefficient: 3, difficulty: 3, examDate: new Date("2026-12-20") }),
        makeSubject({ id: "3", name: "Statistics", coefficient: 2, difficulty: 5, examDate: new Date("2026-12-24") }),
        makeSubject({ id: "4", name: "Networking", coefficient: 3, difficulty: 2, examDate: new Date("2026-12-28") }),
    ];

    it("gives the same result for the same input", () => {
        const first = generatePlan({ subjects, availability: WEEKDAYS, today: TODAY });
        const second = generatePlan({ subjects, availability: WEEKDAYS, today: TODAY });
        expect(second).toEqual(first);
    });

    it("does not modify its input", () => {
        const before = JSON.stringify({ subjects, availability: WEEKDAYS });
        generatePlan({ subjects, availability: WEEKDAYS, today: TODAY });
        expect(JSON.stringify({ subjects, availability: WEEKDAYS })).toBe(before);
    });

    it("plans the four demo subjects, most urgent first", () => {
        const plan = generatePlan({ subjects, availability: WEEKDAYS, today: TODAY });
        expect(plan[0].subjectId).toBe("1"); // Java has the highest score
        for (const subject of subjects) {
            expect(countFor(plan, subject.id)).toBeGreaterThan(0);
        }
    });
});