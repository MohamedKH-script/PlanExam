import { describe, it, expect } from "vitest";
import type { SessionDTO } from "@/lib/plan";
import type { SubjectDTO } from "@/lib/subjects";
import {
    nextSession,
    overdueSessions,
    setupSteps,
    subjectProgress,
    todaySessions,
    upcomingExams,
} from "@/lib/dashboard";

// "Now" is Thursday 10 Dec 2026, 12:00 UTC.
const NOW = "2026-12-10T12:00:00.000Z";
const TODAY = "2026-12-10";

const maths: SubjectDTO = {
    id: "s1", name: "Maths", color: "#FEE2E2", coefficient: 4, difficulty: 4,
    examDate: "2026-12-17T00:00:00.000Z",
};
const stats: SubjectDTO = {
    id: "s2", name: "Stats", color: "#E0F2FE", coefficient: 3, difficulty: 3,
    examDate: "2026-12-14T00:00:00.000Z",
};
const law: SubjectDTO = {
    id: "s3", name: "Law", color: "#ECFCCB", coefficient: 2, difficulty: 2,
    examDate: "2026-12-01T00:00:00.000Z", // already passed
};
const subjects = [maths, stats, law];

function session(id: string, subject: SubjectDTO, start: string, end: string, status: SessionDTO["status"]): SessionDTO {
    return { id, subjectId: subject.id, subjectName: subject.name, color: subject.color, start, end, status };
}

const missed = session("a", maths, "2026-12-09T18:00:00.000Z", "2026-12-09T20:00:00.000Z", "MISSED");
const doneToday = session("b", maths, "2026-12-10T08:00:00.000Z", "2026-12-10T10:00:00.000Z", "DONE");
const laterToday = session("c", stats, "2026-12-10T14:00:00.000Z", "2026-12-10T16:00:00.000Z", "PLANNED");
const overdue = session("d", maths, "2026-12-08T18:00:00.000Z", "2026-12-08T19:00:00.000Z", "PLANNED");
const tomorrow = session("e", maths, "2026-12-11T18:00:00.000Z", "2026-12-11T20:00:00.000Z", "PLANNED");
const sessions = [tomorrow, missed, laterToday, doneToday, overdue]; // deliberately unsorted

describe("todaySessions", () => {
    it("keeps only today's sessions, in time order", () => {
        expect(todaySessions(sessions, TODAY).map((s) => s.id)).toEqual(["b", "c"]);
    });

    it("returns nothing when there are none", () => {
        expect(todaySessions(sessions, "2026-12-20")).toEqual([]);
    });
});

describe("nextSession", () => {
    it("picks the first planned session that has not ended", () => {
        expect(nextSession(sessions, NOW)?.id).toBe("c");
    });

    it("counts a session that is in progress", () => {
        expect(nextSession(sessions, "2026-12-10T15:00:00.000Z")?.id).toBe("c");
    });

    it("moves on once a session has ended", () => {
        expect(nextSession(sessions, "2026-12-10T17:00:00.000Z")?.id).toBe("e");
    });

    it("ignores done and missed sessions and returns null when nothing is left", () => {
        expect(nextSession([doneToday, missed], NOW)).toBeNull();
        expect(nextSession([], NOW)).toBeNull();
    });
});

describe("overdueSessions", () => {
    it("finds past sessions that are still marked as planned", () => {
        expect(overdueSessions(sessions, NOW).map((s) => s.id)).toEqual(["d"]);
    });
});

describe("subjectProgress", () => {
    const result = subjectProgress(subjects, sessions);

    it("lists every subject in exam-date order", () => {
        expect(result.map((p) => p.id)).toEqual(["s3", "s2", "s1"]);
    });

    it("adds up done, planned and missed minutes per subject", () => {
        const m = result.find((p) => p.id === "s1")!;
        expect(m.doneMinutes).toBe(120);
        expect(m.plannedMinutes).toBe(180); // overdue 60 + tomorrow 120
        expect(m.missedMinutes).toBe(120);
        expect(m.missedCount).toBe(1);
    });

    it("computes the percentage from done and still-planned time, ignoring missed", () => {
        expect(result.find((p) => p.id === "s1")!.percent).toBe(40); // 120 / (120 + 180)
        expect(result.find((p) => p.id === "s2")!.percent).toBe(0);
    });

    it("handles a subject with no sessions", () => {
        const l = result.find((p) => p.id === "s3")!;
        expect(l).toMatchObject({ doneMinutes: 0, plannedMinutes: 0, percent: 0 });
    });
});

describe("upcomingExams", () => {
    it("drops passed exams and sorts by how soon they are", () => {
        const exams = upcomingExams(subjects, NOW);
        expect(exams.map((e) => [e.id, e.days])).toEqual([["s2", 4], ["s1", 7]]);
    });
});

describe("setupSteps", () => {
    it("marks each step done once its data exists", () => {
        expect(setupSteps({ subjects: 0, availabilitySlots: 0, sessions: 0 }).map((s) => s.done)).toEqual([false, false, false]);
        expect(setupSteps({ subjects: 2, availabilitySlots: 0, sessions: 0 }).map((s) => s.done)).toEqual([true, false, false]);
        expect(setupSteps({ subjects: 2, availabilitySlots: 5, sessions: 9 }).map((s) => s.done)).toEqual([true, true, true]);
    });

    it("points each step at the right page", () => {
        expect(setupSteps({ subjects: 0, availabilitySlots: 0, sessions: 0 }).map((s) => s.href)).toEqual([
            "/manual-entry",
            "/availability",
            "/planning",
        ]);
    });
});