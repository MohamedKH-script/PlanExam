import { describe, it, expect } from "vitest";
import { generatePlan } from "@/lib/engine/schedule";
import { replanFuture } from "@/lib/engine/replan";
import { daysUntilExam } from "@/lib/engine/priority";
import type {
    AvailabilitySlot,
    ExistingSession,
    PlannedSession,
    SessionStatus,
    Subject,
} from "@/lib/engine/types";

const hm = (hours: number, minutes = 0) => hours * 60 + minutes;

// Every day, 09:00-13:00: two 2-hour blocks per day.
const EVERY_DAY: AvailabilitySlot[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    dayOfWeek: day,
    startMinutes: hm(9),
    endMinutes: hm(13),
}));

function makeSubject(overrides: Partial<Subject> = {}): Subject {
    return {
        id: "s1",
        name: "Test subject",
        coefficient: 2,
        difficulty: 2,
        examDate: new Date("2026-12-20"),
        ...overrides,
    };
}

// Turns planned sessions into database-like sessions, with a status chosen per session.
function toExisting(
    plan: PlannedSession[],
    statusOf: (session: PlannedSession, index: number) => SessionStatus,
): ExistingSession[] {
    return plan.map((session, i) => ({ ...session, id: `e${i}`, status: statusOf(session, i) }));
}

function existingSession(
    id: string,
    subjectId: string,
    start: string,
    end: string,
    status: SessionStatus,
): ExistingSession {
    return { id, subjectId, start: new Date(start), end: new Date(end), status };
}

function countFor(sessions: PlannedSession[], subjectId: string): number {
    return sessions.filter((s) => s.subjectId === subjectId).length;
}

function overlap(a: PlannedSession, b: PlannedSession): boolean {
    return a.start < b.end && b.start < a.end;
}

const A = makeSubject({ id: "A" });
const B = makeSubject({ id: "B" });
const FIRST_PLAN_DAY = new Date("2026-12-01"); // the plan was generated on Dec 1
const TODAY = new Date("2026-12-05"); // replanning happens on Dec 5
const CUTOFF = new Date("2026-12-06T00:00:00Z"); // tomorrow at 00:00 UTC

const basePlan = generatePlan({ subjects: [A, B], availability: EVERY_DAY, today: FIRST_PLAN_DAY });

describe("replanFuture: regression", () => {
    it("with no existing sessions, gives the same sessions as generatePlan", () => {
        const subjects = [
            makeSubject({ id: "1", coefficient: 4, difficulty: 4, examDate: new Date("2026-12-17") }),
            makeSubject({ id: "2", coefficient: 3, difficulty: 3, examDate: new Date("2026-12-20") }),
            makeSubject({ id: "3", coefficient: 2, difficulty: 5, examDate: new Date("2026-12-24") }),
        ];
        const input = { subjects, availability: EVERY_DAY, today: FIRST_PLAN_DAY };
        const result = replanFuture({ ...input, existing: [] });

        expect(result.kept).toEqual([]);
        expect(result.created).toEqual(generatePlan(input));
    });
});

describe("replanFuture: RG-07 (history is never modified)", () => {
    // Everything before the cutoff is DONE, everything after it is still PLANNED.
    const existing = toExisting(basePlan, (s) => (s.start < CUTOFF ? "DONE" : "PLANNED"));
    const result = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing });

    it("keeps every DONE session, unchanged", () => {
        const done = existing.filter((s) => s.status === "DONE");
        expect(done.length).toBeGreaterThan(0);
        for (const session of done) {
            expect(result.kept).toContainEqual(session);
        }
    });

    it("keeps a DONE session even when it is in the future", () => {
        const early = existingSession("early", "A", "2026-12-10T09:00:00Z", "2026-12-10T11:00:00Z", "DONE");
        const r = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: [early] });
        expect(r.kept).toEqual([early]);
    });

    it("keeps a MISSED session, even when it is in the future", () => {
        const missed = existingSession("m", "A", "2026-12-10T09:00:00Z", "2026-12-10T11:00:00Z", "MISSED");
        const r = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: [missed] });
        expect(r.kept).toEqual([missed]);
    });

    it("keeps PLANNED sessions that start before tomorrow (today is frozen)", () => {
        const todaySession = existingSession("t", "A", "2026-12-05T09:00:00Z", "2026-12-05T11:00:00Z", "PLANNED");
        const r = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: [todaySession] });
        expect(r.kept).toEqual([todaySession]);
    });

    it("drops future PLANNED sessions", () => {
        const future = existingSession("f", "A", "2026-12-08T09:00:00Z", "2026-12-08T11:00:00Z", "PLANNED");
        const r = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: [future] });
        expect(r.kept).toEqual([]);
    });

    it("keeps no PLANNED session that starts tomorrow or later", () => {
        for (const session of result.kept) {
            expect(session.status !== "PLANNED" || session.start < CUTOFF).toBe(true);
        }
    });

    it("keeps a PLANNED session that starts before the cutoff and ends after it", () => {
        const crossing = existingSession("c", "A", "2026-12-05T23:00:00Z", "2026-12-06T01:00:00Z", "PLANNED");
        const r = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: [crossing] });
        expect(r.kept).toEqual([crossing]);
    });
});

describe("replanFuture: the new sessions", () => {
    const existing = toExisting(basePlan, (s) => (s.start < CUTOFF ? "DONE" : "PLANNED"));
    const result = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing });

    it("creates sessions", () => {
        expect(result.created.length).toBeGreaterThan(0);
    });

    it("creates nothing before tomorrow", () => {
        for (const s of result.created) expect(s.start.getTime()).toBeGreaterThanOrEqual(CUTOFF.getTime());
    });

    it("RG-01: never plans a subject on or after its exam day", () => {
        for (const s of result.created) {
            expect(daysUntilExam(A.examDate, s.start)).toBeGreaterThanOrEqual(1);
        }
    });

    it("RG-04: every new session lasts between 1 h and 2 h", () => {
        for (const s of result.created) {
            const minutes = (s.end.getTime() - s.start.getTime()) / 60000;
            expect(minutes).toBeGreaterThanOrEqual(60);
            expect(minutes).toBeLessThanOrEqual(120);
        }
    });

    it("RG-02: new sessions never overlap each other", () => {
        for (let i = 1; i < result.created.length; i++) {
            expect(result.created[i - 1].end.getTime()).toBeLessThanOrEqual(result.created[i].start.getTime());
        }
    });

    it("RG-02: new sessions never overlap a kept session in the future", () => {
        const doneEarly = existingSession("d", "A", "2026-12-08T09:00:00Z", "2026-12-08T11:00:00Z", "DONE");
        const missedAhead = existingSession("m", "B", "2026-12-09T09:00:00Z", "2026-12-09T13:00:00Z", "MISSED");
        const r = replanFuture({
            subjects: [A, B],
            availability: EVERY_DAY,
            today: TODAY,
            existing: [doneEarly, missedAhead],
        });

        expect(r.created.length).toBeGreaterThan(0);
        for (const created of r.created) {
            expect(overlap(created, doneEarly)).toBe(false);
            expect(overlap(created, missedAhead)).toBe(false);
        }
    });
});

describe("replanFuture: BF-13 (missed time comes back)", () => {
    // Before the cutoff, A and B alternate. We compare "A's sessions were missed" with "A's were done".
    const past = basePlan.filter((s) => s.start < CUTOFF);

    it("gives a subject more of the remaining time when its sessions were missed", () => {
        const aMissed = toExisting(past, (s) => (s.subjectId === "A" ? "MISSED" : "DONE"));
        const aDone = toExisting(past, () => "DONE");

        const whenMissed = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: aMissed });
        const whenDone = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: aDone });

        expect(past.some((s) => s.subjectId === "A")).toBe(true);
        expect(countFor(whenMissed.created, "A")).toBeGreaterThan(countFor(whenDone.created, "A"));
        expect(countFor(whenMissed.created, "B")).toBeLessThan(countFor(whenDone.created, "B"));
    });

    it("does not give a missed subject more time than the free blocks allow", () => {
        const aMissed = toExisting(past, (s) => (s.subjectId === "A" ? "MISSED" : "DONE"));
        const r = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: aMissed });
        // Dec 6 to Dec 19 = 14 days x 2 blocks
        expect(r.created.length).toBe(28);
    });
});

describe("replanFuture: RG-05 at the boundary", () => {
    const strongA = makeSubject({ id: "A", coefficient: 5, difficulty: 5 });
    const weakB = makeSubject({ id: "B", coefficient: 1, difficulty: 1 });

    it("does not give a third session in a row to the subject that just had two", () => {
        const existing = [
            existingSession("1", "A", "2026-12-05T09:00:00Z", "2026-12-05T11:00:00Z", "PLANNED"),
            existingSession("2", "A", "2026-12-05T11:00:00Z", "2026-12-05T13:00:00Z", "PLANNED"),
        ];
        const r = replanFuture({ subjects: [strongA, weakB], availability: EVERY_DAY, today: TODAY, existing });
        expect(r.created[0].subjectId).toBe("B");
    });

    it("uses chronological order, even when the existing sessions come in a different order", () => {
        const existing = [
            existingSession("2", "A", "2026-12-05T11:00:00Z", "2026-12-05T13:00:00Z", "PLANNED"),
            existingSession("1", "A", "2026-12-05T09:00:00Z", "2026-12-05T11:00:00Z", "PLANNED"),
            existingSession("0", "B", "2026-12-04T09:00:00Z", "2026-12-04T11:00:00Z", "DONE"),
        ];
        const r = replanFuture({ subjects: [strongA, weakB], availability: EVERY_DAY, today: TODAY, existing });
        expect(r.created[0].subjectId).toBe("B");
    });

    it("counts frozen PLANNED sessions of today as sessions already given", () => {
        const existing = [
            existingSession("1", "A", "2026-12-05T09:00:00Z", "2026-12-05T11:00:00Z", "PLANNED"),
            existingSession("2", "A", "2026-12-05T11:00:00Z", "2026-12-05T13:00:00Z", "PLANNED"),
        ];
        const withToday = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing });
        const without = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing: [] });
        // A already has 2 sessions, so it should get fewer of the new ones than when it has none.
        expect(countFor(withToday.created, "A")).toBeLessThan(countFor(without.created, "A"));
    });
});

describe("replanFuture: empty cases", () => {
    it("creates nothing when every exam has passed, but still returns the history", () => {
        const done = existingSession("d", "A", "2026-12-03T09:00:00Z", "2026-12-03T11:00:00Z", "DONE");
        const passed = makeSubject({ id: "A", examDate: new Date("2026-12-01") });
        const r = replanFuture({ subjects: [passed], availability: EVERY_DAY, today: TODAY, existing: [done] });
        expect(r.created).toEqual([]);
        expect(r.kept).toEqual([done]);
    });

    it("creates nothing without availability", () => {
        const r = replanFuture({ subjects: [A, B], availability: [], today: TODAY, existing: [] });
        expect(r.created).toEqual([]);
    });

    it("creates nothing when the exam is tomorrow", () => {
        const tomorrow = makeSubject({ id: "A", examDate: new Date("2026-12-06") });
        const r = replanFuture({ subjects: [tomorrow], availability: EVERY_DAY, today: TODAY, existing: [] });
        expect(r.created).toEqual([]);
    });

    it("drops future PLANNED sessions when nothing can be planned anymore", () => {
        const future = existingSession("f", "A", "2026-12-08T09:00:00Z", "2026-12-08T11:00:00Z", "PLANNED");
        const passed = makeSubject({ id: "A", examDate: new Date("2026-12-01") });
        const r = replanFuture({ subjects: [passed], availability: EVERY_DAY, today: TODAY, existing: [future] });
        expect(r.kept).toEqual([]);
        expect(r.created).toEqual([]);
    });
});

describe("replanFuture: reliability", () => {
    const existing = toExisting(basePlan, (s, i) => (s.start < CUTOFF ? (i % 2 === 0 ? "MISSED" : "DONE") : "PLANNED"));

    it("gives the same result for the same input", () => {
        const first = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing });
        const second = replanFuture({ subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing });
        expect(second).toEqual(first);
    });

    it("does not modify its input", () => {
        const input = { subjects: [A, B], availability: EVERY_DAY, today: TODAY, existing };
        const before = JSON.stringify(input);
        replanFuture(input);
        expect(JSON.stringify(input)).toBe(before);
    });
});