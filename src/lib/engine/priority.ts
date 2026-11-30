import type {Subject} from "./types.ts";
const MS_PER_DAY =24 * 60 * 60 * 1000;

function utcDay(date: Date): number {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function daysUntilExam(examDate: Date , today: Date): number {
    return Math.round((utcDay(examDate) - utcDay(today)) / MS_PER_DAY);
}

export function priorityScore(subject : Subject , today: Date):number{
    const daysLeft = daysUntilExam(subject.examDate , today);
    if (daysLeft < 0) {return 0;}
    return((subject.coefficient * subject.difficulty) / Math.max(daysLeft , 1))
}
