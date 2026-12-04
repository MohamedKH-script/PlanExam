// A subject as the browser sees it: dates travel as ISO strings.
export type SubjectDTO = {
    id: string;
    name: string;
    color: string;
    coefficient: number;
    difficulty: number; // 1 to 5
    examDate: string; // ISO date, UTC midnight
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function utcDay(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function daysUntil(examDateIso: string, now: Date): number {
    return Math.round((utcDay(new Date(examDateIso)) - utcDay(now)) / MS_PER_DAY);
}

export function countdownLabel(days: number): string {
    if (days < 0) return "Exam passed";
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    return `In ${days} days`;
}

const DIFFICULTY_LABELS: Record<number, string> = {
    1: "Very easy",
    2: "Easy",
    3: "Medium",
    4: "Hard",
    5: "Very hard",
};

export function difficultyLabel(level: number): string {
    return DIFFICULTY_LABELS[level] ?? String(level);
}

export function formatExamDate(iso: string): string {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    }).format(new Date(iso));
}
// Colors a subject can have. The server picks one of these when none is sent.
export const SUBJECT_COLORS = [
    "#1F6F8B",
    "#D4F23B",
    "#0B0D0E",
    "#8FA3AB",
    "#E8A33D",
    "#7B6CF6",
    "#E0645C",
    "#3FB68B",
] as const;

// Converts a database row into the shape the browser receives.
export function toSubjectDTO(row: {
    id: string;
    name: string;
    color: string;
    coefficient: number;
    difficulty: number;
    examDate: Date;
}): SubjectDTO {
    return {
        id: row.id,
        name: row.name,
        color: row.color,
        coefficient: row.coefficient,
        difficulty: row.difficulty,
        examDate: row.examDate.toISOString(),
    };
}