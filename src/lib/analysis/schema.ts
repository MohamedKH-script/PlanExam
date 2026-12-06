import { z } from "zod";

/** What the AI returns. Lenient on purpose: normalizeAnalysis does the cleaning. */
export const rawAnalysisSchema = z.object({
    subjects: z.array(
        z.object({
            name: z.string(),
            coefficient: z.number().nullable().optional(),
            difficulty: z.number().nullable().optional(),
            examDate: z.string().nullable().optional(), // "YYYY-MM-DD"
        }),
    ),
    availability: z.array(
        z.object({
            dayOfWeek: z.number(),
            startMinutes: z.number(),
            endMinutes: z.number(),
        }),
    ),
    assumptions: z.array(z.string()),
});

export type RawAnalysis = z.infer<typeof rawAnalysisSchema>;

export type AnalyzedSubject = {
    name: string;
    coefficient: number; // 1 to 20
    difficulty: number; // 1 to 5
    examDate: string | null; // "YYYY-MM-DD", null when missing or unusable
};

export type AnalyzedSlot = {
    dayOfWeek: number; // 0 = Monday ... 6 = Sunday, like the engine
    startMinutes: number;
    endMinutes: number;
};

export type AnalysisResult = {
    subjects: AnalyzedSubject[];
    availability: AnalyzedSlot[];
    assumptions: string[];
};

const MAX_SUBJECTS = 20;
const MAX_ASSUMPTIONS = 30;
const FIRST_MINUTE = 6 * 60; // the availability grid starts at 06:00
const LAST_MINUTE = 24 * 60;
const MIN_SLOT_MINUTES = 60;
const DEFAULT_COEFFICIENT = 1;
const DEFAULT_DIFFICULTY = 3;

function clampInt(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, Math.round(value)));
}

/** True for a real calendar date written as YYYY-MM-DD. */
function isRealDate(key: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const date = new Date(`${key}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === key;
}

function normalizeSubjects(raw: RawAnalysis["subjects"], today: string, notes: string[]): AnalyzedSubject[] {
    const seen = new Set<string>();
    const subjects: AnalyzedSubject[] = [];

    for (const item of raw) {
        if (subjects.length >= MAX_SUBJECTS) break;

        const name = item.name.trim().replace(/\s+/g, " ").slice(0, 100);
        const key = name.toLowerCase();
        if (!name || seen.has(key)) continue;
        seen.add(key);

        let coefficient = DEFAULT_COEFFICIENT;
        if (item.coefficient == null || !Number.isFinite(item.coefficient)) {
            notes.push(`No coefficient given for ${name}: assumed ${DEFAULT_COEFFICIENT}.`);
        } else {
            coefficient = clampInt(item.coefficient, 1, 20);
        }

        let difficulty = DEFAULT_DIFFICULTY;
        if (item.difficulty == null || !Number.isFinite(item.difficulty)) {
            notes.push(`No difficulty given for ${name}: assumed ${DEFAULT_DIFFICULTY} out of 5.`);
        } else {
            difficulty = clampInt(item.difficulty, 1, 5);
        }

        let examDate: string | null = null;
        const given = item.examDate?.trim();
        if (!given) {
            notes.push(`No exam date found for ${name}.`);
        } else if (!isRealDate(given)) {
            notes.push(`The exam date for ${name} could not be understood, so it was left empty.`);
        } else if (given < today) {
            notes.push(`The exam date for ${name} (${given}) is in the past, so it was left empty.`);
        } else {
            examDate = given;
        }

        subjects.push({ name, coefficient, difficulty, examDate });
    }
    return subjects;
}

/**
 * Whole hours only, inside the grid's 06:00 to 24:00 range, at least one hour long.
 * Rounding is conservative (the start goes up, the end goes down), so a slot never
 * claims time the student did not offer. Overlapping slots are merged.
 */
function normalizeSlots(raw: RawAnalysis["availability"]): AnalyzedSlot[] {
    const perDay: Array<Array<[number, number]>> = Array.from({ length: 7 }, () => []);

    for (const slot of raw) {
        if (![slot.dayOfWeek, slot.startMinutes, slot.endMinutes].every(Number.isFinite)) continue;

        const day = Math.round(slot.dayOfWeek);
        if (day < 0 || day > 6) continue;

        const start = Math.max(FIRST_MINUTE, Math.ceil(slot.startMinutes / 60) * 60);
        const end = Math.min(LAST_MINUTE, Math.floor(slot.endMinutes / 60) * 60);
        if (end - start < MIN_SLOT_MINUTES) continue;

        perDay[day].push([start, end]);
    }

    const slots: AnalyzedSlot[] = [];
    for (let day = 0; day < 7; day++) {
        const ranges = perDay[day].sort((a, b) => a[0] - b[0]);
        let current: [number, number] | null = null;

        for (const [start, end] of ranges) {
            if (current && start <= current[1]) {
                current[1] = Math.max(current[1], end);
            } else {
                if (current) slots.push({ dayOfWeek: day, startMinutes: current[0], endMinutes: current[1] });
                current = [start, end];
            }
        }
        if (current) slots.push({ dayOfWeek: day, startMinutes: current[0], endMinutes: current[1] });
    }
    return slots;
}

/** Cleans the AI's answer. `today` is "YYYY-MM-DD" in UTC. */
export function normalizeAnalysis(raw: RawAnalysis, today: string): AnalysisResult {
    const generated: string[] = [];
    const subjects = normalizeSubjects(raw.subjects, today, generated);
    const availability = normalizeSlots(raw.availability);

    const own = raw.assumptions.map((text) => text.trim().slice(0, 300)).filter(Boolean);
    const assumptions = [...new Set([...own, ...generated])].slice(0, MAX_ASSUMPTIONS);

    return { subjects, availability, assumptions };
}

/** The shape stored in TextAnalysis.result. Checked again when read back from the database. */
export const analysisResultSchema = z.object({
    subjects: z.array(
        z.object({
            name: z.string(),
            coefficient: z.number(),
            difficulty: z.number(),
            examDate: z.string().nullable(),
        }),
    ),
    availability: z.array(
        z.object({
            dayOfWeek: z.number(),
            startMinutes: z.number(),
            endMinutes: z.number(),
        }),
    ),
    assumptions: z.array(z.string()),
});