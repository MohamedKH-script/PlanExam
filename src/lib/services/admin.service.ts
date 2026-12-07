import { prisma } from "@/lib/db/prisma";
import { addDays } from "@/lib/calendar";
import { bucketByDay, successRate, toAdminUserDTO, type DayCount } from "@/lib/admin";
import { USERS_PAGE_SIZE, type ListUsersQuery } from "@/lib/validators/admin";

const DAY_MS = 24 * 60 * 60 * 1000;
const SIGNUP_DAYS = 14;

export async function listUsers(query: ListUsersQuery) {
    const search = query.q?.trim();
    const where = {
        ...(search
            ? {
                OR: [
                    { firstName: { contains: search, mode: "insensitive" as const } },
                    { lastName: { contains: search, mode: "insensitive" as const } },
                    { email: { contains: search, mode: "insensitive" as const } },
                ],
            }
            : {}),
        ...(query.status === "suspended"
            ? { suspended: true }
            : query.status === "active"
                ? { suspended: false }
                : {}),
    };

    const [total, rows] = await Promise.all([
        prisma.user.count({ where }),
        prisma.user.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (query.page - 1) * USERS_PAGE_SIZE,
            take: USERS_PAGE_SIZE,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                suspended: true,
                major: true,
                createdAt: true,
                _count: { select: { subjects: true } },
            },
        }),
    ]);

    return {
        users: rows.map(toAdminUserDTO),
        page: query.page,
        pageSize: USERS_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)),
    };
}

export type UserActionResult = { ok: true } | { ok: false; reason: "NOT_FOUND" | "SELF" | "ADMIN_TARGET" };

// Checks that `targetId` is a student account that an admin may change.
async function checkTarget(adminId: string, targetId: string): Promise<UserActionResult> {
    if (targetId === adminId) return { ok: false, reason: "SELF" };

    const target = await prisma.user.findUnique({ where: { id: targetId }, select: { role: true } });
    if (!target) return { ok: false, reason: "NOT_FOUND" };
    if (target.role === "ADMIN") return { ok: false, reason: "ADMIN_TARGET" };
    return { ok: true };
}

export async function setSuspended(adminId: string, targetId: string, suspended: boolean): Promise<UserActionResult> {
    const check = await checkTarget(adminId, targetId);
    if (!check.ok) return check;

    await prisma.user.update({ where: { id: targetId }, data: { suspended } });
    return { ok: true };
}

// Permanent. The user's subjects, availability, plans, sessions and analyses are deleted with them.
export async function deleteUser(adminId: string, targetId: string): Promise<UserActionResult> {
    const check = await checkTarget(adminId, targetId);
    if (!check.ok) return check;

    await prisma.user.delete({ where: { id: targetId } });
    return { ok: true };
}

export type AdminStatistics = {
    users: {
        total: number;
        students: number;
        admins: number;
        suspended: number;
        newLast7Days: number;
        withSubjects: number;
        withPlan: number;
    };
    subjects: { total: number };
    sessions: { total: number; planned: number; done: number; missed: number };
    analyses: { total: number; successful: number; failed: number; last7Days: number; successRate: number | null };
    signupsPerDay: DayCount[];
};

export async function getStatistics(now: Date = new Date()): Promise<AdminStatistics> {
    const today = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const chartStart = new Date(`${addDays(today, -(SIGNUP_DAYS - 1))}T00:00:00Z`);

    const [
        total,
        students,
        admins,
        suspended,
        newLast7Days,
        withSubjects,
        withPlan,
        subjects,
        sessionGroups,
        successful,
        failed,
        analysesLast7Days,
        recentSignups,
    ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: "STUDENT" } }),
        prisma.user.count({ where: { role: "ADMIN" } }),
        prisma.user.count({ where: { suspended: true } }),
        prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
        prisma.user.count({ where: { role: "STUDENT", subjects: { some: {} } } }),
        prisma.user.count({ where: { role: "STUDENT", plans: { some: {} } } }),
        prisma.subject.count(),
        prisma.session.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.textAnalysis.count({ where: { status: "SUCCESS" } }),
        prisma.textAnalysis.count({ where: { status: "FAILED" } }),
        prisma.textAnalysis.count({ where: { createdAt: { gte: weekAgo } } }),
        prisma.user.findMany({ where: { createdAt: { gte: chartStart } }, select: { createdAt: true } }),
    ]);

    const sessionCount = (status: "PLANNED" | "DONE" | "MISSED") =>
        sessionGroups.find((group) => group.status === status)?._count._all ?? 0;
    const planned = sessionCount("PLANNED");
    const done = sessionCount("DONE");
    const missed = sessionCount("MISSED");

    return {
        users: { total, students, admins, suspended, newLast7Days, withSubjects, withPlan },
        subjects: { total: subjects },
        sessions: { total: planned + done + missed, planned, done, missed },
        analyses: {
            total: successful + failed,
            successful,
            failed,
            last7Days: analysesLast7Days,
            successRate: successRate(successful, failed),
        },
        signupsPerDay: bucketByDay(
            recentSignups.map((user) => user.createdAt),
            today,
            SIGNUP_DAYS,
        ),
    };
}