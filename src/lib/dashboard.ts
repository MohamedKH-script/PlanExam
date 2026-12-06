import { sessionMinutes } from "@/lib/calendar";
import type { SessionDTO } from "@/lib/plan";
import { daysUntil, type SubjectDTO } from "@/lib/subjects";

export function todaySessions(sessions: SessionDTO[], today: string): SessionDTO[] {
    return sessions
        .filter((s) => s.start.slice(0, 10) === today)
        .sort((a, b) => a.start.localeCompare(b.start));
}

export function nextSession(sessions: SessionDTO[], now: string): SessionDTO | null {
    const upcoming = sessions
        .filter((s) => s.status === "PLANNED" && s.end > now)
        .sort((a, b) => a.start.localeCompare(b.start));
    return upcoming[0] ?? null;
}

export function overdueSessions(sessions: SessionDTO[], now: string): SessionDTO[] {
    return sessions
        .filter((s) => s.status === "PLANNED" && s.end <= now)
        .sort((a, b) => a.start.localeCompare(b.start));
}

export type SubjectProgress = {
    id: string;
    name: string;
    color: string;
    doneMinutes: number;
    plannedMinutes: number;
    missedMinutes: number;
    missedCount: number;
    // done / (done + still planned). Missed sessions are left out so catching up can still reach 100%.
    percent: number;
};

export function subjectProgress(subjects: SubjectDTO[], sessions: SessionDTO[]): SubjectProgress[] {
    return [...subjects]
        .sort((a, b) => a.examDate.localeCompare(b.examDate))
        .map((subject) => {
            let done = 0;
            let planned = 0;
            let missed = 0;
            let missedCount = 0;

            for (const session of sessions) {
                if (session.subjectId !== subject.id) continue;
                const minutes = sessionMinutes(session);
                if (session.status === "DONE") done += minutes;
                else if (session.status === "MISSED") {
                    missed += minutes;
                    missedCount += 1;
                } else planned += minutes;
            }

            const base = done + planned;
            return {
                id: subject.id,
                name: subject.name,
                color: subject.color,
                doneMinutes: done,
                plannedMinutes: planned,
                missedMinutes: missed,
                missedCount,
                percent: base === 0 ? 0 : Math.round((done / base) * 100),
            };
        });
}

export type UpcomingExam = SubjectDTO & { days: number };

export function upcomingExams(subjects: SubjectDTO[], now: string): UpcomingExam[] {
    const current = new Date(now);
    return subjects
        .map((subject) => ({ ...subject, days: daysUntil(subject.examDate, current) }))
        .filter((subject) => subject.days >= 0)
        .sort((a, b) => a.days - b.days || a.name.localeCompare(b.name));
}

export type SetupStep = {
    key: "subjects" | "availability" | "plan";
    label: string;
    href: string;
    done: boolean;
};

// The three things a new student does, in order.
export function setupSteps(counts: {
    subjects: number;
    availabilitySlots: number;
    sessions: number;
}): SetupStep[] {
    return [
        { key: "subjects", label: "Add your subjects", href: "/manual-entry", done: counts.subjects > 0 },
        { key: "availability", label: "Pick your free hours", href: "/availability", done: counts.availabilitySlots > 0 },
        { key: "plan", label: "Generate your plan", href: "/planning", done: counts.sessions > 0 },
    ];
}