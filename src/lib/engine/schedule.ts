import { daysUntilExam, priorityScore } from "./priority";
import { buildWindows, splitIntoBlocks } from "./slots";
import type {PlanInput, PlannedSession, TimeWindow, Candidate} from "./types";

export const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EPSILON = 1e-9; // two values closer than this count as a tie


export function utcMidnight(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function isBetter(a: Candidate, aValue: number, b: Candidate, bValue: number): boolean {
    if (Math.abs(aValue - bValue) > EPSILON) return aValue > bValue;

    const byExam = a.subject.examDate.getTime() - b.subject.examDate.getTime();
    if (byExam !== 0) return byExam < 0;

    return a.subject.id < b.subject.id;
}

function isEligible(candidate: Candidate , start: Date):boolean{
    return daysUntilExam(candidate.subject.examDate, start) >= 1;
}

function isOnEve(candidate:Candidate , start: Date):boolean{
    return daysUntilExam(candidate.subject.examDate, start) === 1;
}

function isStreaking(s:PlannedSession[] , c:Candidate):boolean{
    if(s.length <2)return false;
    return (s[s.length-1].subjectId === c.subject.id && s[s.length-2].subjectId === c.subject.id);
}

function pickBest(pool:Candidate[]):Candidate{
    let best = pool[0];
    let bestValue = best.score /(best.count + 1);
    for(const candidate of pool.slice(1)) {
        const value = candidate.score / (candidate.count + 1);
        if(isBetter(candidate, value, best, bestValue)){
            best = candidate;
            bestValue = value;
        }
    }
    return best;
}

export function fillBlocks(candidates: Candidate[], blocks:TimeWindow[], history:PlannedSession[]):PlannedSession[]{
    const sessions = [...history];
    for (const block of blocks) {
        const eligible = candidates.filter((c)=>isEligible(c , block.start));
        if (eligible.length === 0) continue;
        const withoutStreak =eligible.filter((c)=> !isStreaking(sessions , c));
        const afterStreak = withoutStreak.length > 0 ? withoutStreak : eligible;
        const onEve =afterStreak.filter((c)=>isOnEve(c , block.start));
        const pool = onEve.length >0 ? onEve : afterStreak;
        const chosen =pickBest(pool)

        chosen.count += 1;
        sessions.push({
            subjectId: chosen.subject.id,
            start: block.start,
            end: block.end,
        });
    }
    return sessions.slice(history.length);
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

    return fillBlocks(candidates , blocks , []);
}