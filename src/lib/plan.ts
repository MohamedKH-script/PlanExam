import type { SessionStatus } from "@/lib/engine/types";

// A study session as the browser sees it: dates travel as ISO strings, and the
// subject's name and color come with it so the calendar needs no second request.
export type SessionDTO = {
    id: string;
    subjectId: string;
    subjectName: string;
    color: string;
    start: string; // ISO, UTC
    end: string; // ISO, UTC
    status: SessionStatus;
};

// Converts a database row (with its subject) into the shape the browser receives.
export function toSessionDTO(row: {
    id: string;
    subjectId: string;
    start: Date;
    end: Date;
    status: SessionStatus;
    subject: { name: string; color: string };
}): SessionDTO {
    return {
        id: row.id,
        subjectId: row.subjectId,
        subjectName: row.subject.name,
        color: row.subject.color,
        start: row.start.toISOString(),
        end: row.end.toISOString(),
        status: row.status,
    };
}
