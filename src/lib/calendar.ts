import { DAY_LABELS, DAY_NAMES } from "@/lib/availability";
import type { SessionDTO } from "@/lib/plan";
import { subjectAccentColor, subjectTextColor } from "@/lib/colors";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseDateKey(dateKey: string): Date {
    return new Date(`${dateKey}T00:00:00Z`);
}

function dayAndMonth(date: Date): string {
    return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

function weekdayIndex(dateKey: string): number {
    return (parseDateKey(dateKey).getUTCDay() + 6) % 7;
}

export function weekdayLabel(dateKey: string): string {
    return DAY_LABELS[weekdayIndex(dateKey)];
}

export function dayOfMonth(dateKey: string): number {
    return parseDateKey(dateKey).getUTCDate();
}

export function formatDayHeading(dateKey: string): string {
    return `${DAY_NAMES[weekdayIndex(dateKey)]} ${dayAndMonth(parseDateKey(dateKey))}`;
}

export function formatWeekRange(weekStartKey: string): string {
    const start = parseDateKey(weekStartKey);
    const end = parseDateKey(addDays(weekStartKey, 6));
    return `${dayAndMonth(start)} – ${dayAndMonth(end)} ${end.getUTCFullYear()}`;
}

export function formatTimeRange(startIso: string, endIso: string): string {
    const start = startIso.slice(11, 16);
    let end = endIso.slice(11, 16);
    if (end === "00:00" && endIso.slice(0, 10) > startIso.slice(0, 10)) end = "24:00";
    return `${start}–${end}`;
}

export function sessionMinutes(session: Pick<SessionDTO, "start" | "end">): number {
    return Math.round((new Date(session.end).getTime() - new Date(session.start).getTime()) / 60000);
}

export function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function addDays(dateKey: string, days: number): string {
    const date = parseDateKey(dateKey);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export function mondayOf(dateKey: string): string {
    return addDays(dateKey, -weekdayIndex(dateKey));
}

export function weekDates(weekStartKey: string): string[] {
    return Array.from({ length: 7 }, (_, i) => addDays(weekStartKey, i));
}

export function sessionsByDate(sessions: SessionDTO[]): Record<string, SessionDTO[]> {
    const result: Record<string, SessionDTO[]> = {};
    const sorted = [...sessions].sort((a, b) => a.start.localeCompare(b.start));
    for (const session of sorted) {
        const date = session.start.slice(0, 10);
        (result[date] ??= []).push(session);
    }
    return result;
}

export type WeekBounds = { first: string; last: string };

export function weekBounds(sessions: SessionDTO[]): WeekBounds | null {
    if (sessions.length === 0) return null;
    let min = sessions[0].start;
    let max = sessions[0].start;
    for (const session of sessions) {
        if (session.start < min) min = session.start;
        if (session.start > max) max = session.start;
    }
    return { first: mondayOf(min.slice(0, 10)), last: mondayOf(max.slice(0, 10)) };
}

export function clampWeek(weekStart: string, bounds: WeekBounds): string {
    if (weekStart < bounds.first) return bounds.first;
    if (weekStart > bounds.last) return bounds.last;
    return weekStart;
}

export function pickDay(
    weekStart: string,
    today: string,
    byDate: Record<string, SessionDTO[]>,
): string {
    const days = weekDates(weekStart);
    if (days.includes(today)) return today;
    return days.find((d) => (byDate[d]?.length ?? 0) > 0) ?? days[0];
}

export type CalendarSummary = {
    sessionCount: number;
    totalMinutes: number;
    dayCount: number;
    subjects: Array<{ id: string; name: string; color: string; sessions: number; minutes: number }>;
};

export function summarizeSessions(sessions: SessionDTO[]): CalendarSummary {
    const bySubject = new Map<string, CalendarSummary["subjects"][number]>();
    const days = new Set<string>();
    let totalMinutes = 0;

    for (const session of sessions) {
        const minutes = sessionMinutes(session);
        totalMinutes += minutes;
        days.add(session.start.slice(0, 10));

        const entry = bySubject.get(session.subjectId) ?? {
            id: session.subjectId,
            name: session.subjectName,
            color: session.color,
            sessions: 0,
            minutes: 0,
        };
        entry.sessions += 1;
        entry.minutes += minutes;
        bySubject.set(session.subjectId, entry);
    }

    return {
        sessionCount: sessions.length,
        totalMinutes,
        dayCount: days.size,
        subjects: [...bySubject.values()].sort((a, b) => b.minutes - a.minutes),
    };
}
/* ---------- FullCalendar helpers ---------- */

export type CalendarEvent = {
    id: string;
    title: string;
    start: string;
    end: string;
    backgroundColor: string;
    borderColor: string;
    textColor: string;
    classNames: string[];
};

export function toCalendarEvents(sessions: SessionDTO[]): CalendarEvent[] {
    return sessions.map((s) => ({
        id: s.id,
        title: s.subjectName,
        start: s.start,
        end: s.end,
        backgroundColor: s.color,
        borderColor: subjectAccentColor(s.color),
        textColor: subjectTextColor(s.color),
        classNames: [`status-${s.status.toLowerCase()}`],
    }));
}

function minutesOfDay(iso: string): number {
    return parseInt(iso.slice(11, 13), 10) * 60 + parseInt(iso.slice(14, 16), 10);
}

function hourLabel(hour: number): string {
    return `${String(hour).padStart(2, "0")}:00:00`;
}

export function timeRange(sessions: SessionDTO[]): { min: string; max: string } {
    if (sessions.length === 0) return { min: "08:00:00", max: "20:00:00" };

    let earliest = 24 * 60;
    let latest = 0;
    for (const s of sessions) {
        const startsOn = s.start.slice(0, 10);
        const endMinutes = s.end.slice(0, 10) > startsOn ? 24 * 60 : minutesOfDay(s.end);
        earliest = Math.min(earliest, minutesOfDay(s.start));
        latest = Math.max(latest, endMinutes);
    }

    let from = Math.floor(earliest / 60);
    let to = Math.ceil(latest / 60);
    if (to - from < 4) {
        to = Math.min(24, from + 4);
        from = Math.max(0, to - 4);
    }
    return { min: hourLabel(from), max: hourLabel(to) };
}