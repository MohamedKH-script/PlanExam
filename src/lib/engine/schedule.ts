import { daysUntilExam, priorityScore } from "./priority";
import { buildWindows, splitIntoBlocks } from "./slots";
import type { PlanInput, PlannedSession, Subject } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EPSILON = 1e-9; // two values closer than this count as a tie

type Candidate = { subject: Subject; score: number; count: number };

function utcMidnight(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function isBetter(a: Candidate, aValue: number, b: Candidate, bValue: number): boolean {
    if (Math.abs(aValue - bValue) > EPSILON) return aValue > bValue;

    const byExam = a.subject.examDate.getTime() - b.subject.examDate.getTime();
    if (byExam !== 0) return byExam < 0;

    return a.subject.id < b.subject.id;
}

export function generatePlan({ subjects, availability, today }: PlanInput): PlannedSession[] {
    const candidates: Candidate[] = subjects
        .map((subject) => ({ subject, score: priorityScore(subject, today), count: 0 }))
        .filter((c) => c.score > 0);

    if (candidates.length === 0 || availability.length === 0) return [];

    const firstDay = new Date(utcMidnight(today) + MS_PER_DAY);
    const lastExam = Math.max(...candidates.map((c) => utcMidnight(c.subject.examDate)));
    const lastDay = new Date(lastExam - MS_PER_DAY);
    if (lastDay.getTime() < firstDay.getTime()) return [];

    const blocks = buildWindows(availability, firstDay, lastDay).flatMap(splitIntoBlocks);

    const sessions: PlannedSession[] = [];

    for (const block of blocks) {
        let best: Candidate | null = null;
        let bestValue = 0;

        for (const candidate of candidates) {
            // RG-01: never on or after the exam day.
            if (daysUntilExam(candidate.subject.examDate, block.start) < 1) continue;

            // RG-03: the more blocks a subject already got, the lower its value.
            const value = candidate.score / (candidate.count + 1);

            if (best === null || isBetter(candidate, value, best, bestValue)) {
                best = candidate;
                bestValue = value;
            }
        }

        if (best === null) continue; // nobody can use this block

        best.count += 1;
        sessions.push({
            subjectId: best.subject.id,
            start: block.start,
            end: block.end,
        });
    }

    return sessions;
}