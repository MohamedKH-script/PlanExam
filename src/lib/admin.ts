import { addDays } from "@/lib/calendar";

export type DayCount = { date: string; count: number };

/** One entry per UTC day, oldest first, ending on `today` ("YYYY-MM-DD"). Dates outside the window are ignored. */
export function bucketByDay(dates: Date[], today: string, days: number): DayCount[] {
    const keys = Array.from({ length: days }, (_, i) => addDays(today, i - (days - 1)));
    const counts = new Map(keys.map((key) => [key, 0]));

    for (const date of dates) {
        const key = date.toISOString().slice(0, 10);
        if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return keys.map((date) => ({ date, count: counts.get(date) ?? 0 }));
}

// Share of analyses that succeeded, as a whole percent. Null when there are none.
export function successRate(successful: number, failed: number): number | null {
    const total = successful + failed;
    return total === 0 ? null : Math.round((successful / total) * 100);
}

export type AdminUserDTO = {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: "STUDENT" | "ADMIN";
    suspended: boolean;
    major: string | null;
    createdAt: string; // ISO
    subjectCount: number;
};

export function toAdminUserDTO(row: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: "STUDENT" | "ADMIN";
    suspended: boolean;
    major: string | null;
    createdAt: Date;
    _count: { subjects: number };
}): AdminUserDTO {
    return {
        id: row.id,
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email,
        role: row.role,
        suspended: row.suspended,
        major: row.major,
        createdAt: row.createdAt.toISOString(),
        subjectCount: row._count.subjects,
    };
}

// Whole percent of `part` in `total`; 0 when there is no total.
export function percentOf(part: number, total: number): number {
    return total === 0 ? 0 : Math.round((part / total) * 100);
}

// A link to the users list. Defaults are left out of the URL.
export function usersHref(query: { q?: string; status?: "all" | "active" | "suspended"; page?: number }): string {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.status && query.status !== "all") params.set("status", query.status);
    if (query.page && query.page > 1) params.set("page", String(query.page));
    const search = params.toString();
    return search ? `/admin/users?${search}` : "/admin/users";
}