import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: {
        user: { count: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
        subject: { count: vi.fn() },
        session: { groupBy: vi.fn() },
        textAnalysis: { count: vi.fn() },
    },
}));

import { prisma } from "@/lib/db/prisma";
import { deleteUser, getStatistics, listUsers, setSuspended } from "@/lib/services/admin.service";

beforeEach(() => {
    vi.resetAllMocks();
});

describe("listUsers", () => {
    const row = (id: string) => ({
        id,
        firstName: "A",
        lastName: "B",
        email: `${id}@x.com`,
        role: "STUDENT",
        suspended: false,
        major: null,
        createdAt: new Date("2026-12-01T10:00:00.000Z"),
        _count: { subjects: 2 },
    });

    it("searches names and email, filters by status, and pages by 20", async () => {
        vi.mocked(prisma.user.count).mockResolvedValue(45);
        vi.mocked(prisma.user.findMany).mockResolvedValue([row("u1")] as never);

        const result = await listUsers({ q: "cam", status: "suspended", page: 2 });

        expect(prisma.user.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    OR: [
                        { firstName: { contains: "cam", mode: "insensitive" } },
                        { lastName: { contains: "cam", mode: "insensitive" } },
                        { email: { contains: "cam", mode: "insensitive" } },
                    ],
                    suspended: true,
                },
                skip: 20,
                take: 20,
                orderBy: { createdAt: "desc" },
            }),
        );
        expect(result).toMatchObject({ page: 2, pageSize: 20, total: 45, totalPages: 3 });
        expect(result.users[0]).toMatchObject({ id: "u1", subjectCount: 2, createdAt: "2026-12-01T10:00:00.000Z" });
    });

    it("lists everyone, with no filter, when nothing is asked", async () => {
        vi.mocked(prisma.user.count).mockResolvedValue(0);
        vi.mocked(prisma.user.findMany).mockResolvedValue([] as never);

        const result = await listUsers({ q: undefined, status: "all", page: 1 });

        expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {}, skip: 0 }));
        expect(result.totalPages).toBe(1);
    });

    it("filters active accounts", async () => {
        vi.mocked(prisma.user.count).mockResolvedValue(0);
        vi.mocked(prisma.user.findMany).mockResolvedValue([] as never);

        await listUsers({ q: undefined, status: "active", page: 1 });

        expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { suspended: false } }));
    });
});

describe("setSuspended", () => {
    it("refuses to change the admin's own account, without touching the database", async () => {
        expect(await setSuspended("a1", "a1", true)).toEqual({ ok: false, reason: "SELF" });
        expect(prisma.user.findUnique).not.toHaveBeenCalled();
        expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it("reports a user that does not exist", async () => {
        vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
        expect(await setSuspended("a1", "u1", true)).toEqual({ ok: false, reason: "NOT_FOUND" });
        expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it("refuses to change another admin", async () => {
        vi.mocked(prisma.user.findUnique).mockResolvedValue({ role: "ADMIN" } as never);
        expect(await setSuspended("a1", "a2", true)).toEqual({ ok: false, reason: "ADMIN_TARGET" });
        expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it("suspends and reactivates a student", async () => {
        vi.mocked(prisma.user.findUnique).mockResolvedValue({ role: "STUDENT" } as never);

        expect(await setSuspended("a1", "u1", true)).toEqual({ ok: true });
        expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { suspended: true } });

        await setSuspended("a1", "u1", false);
        expect(prisma.user.update).toHaveBeenLastCalledWith({ where: { id: "u1" }, data: { suspended: false } });
    });
});

describe("deleteUser", () => {
    it("refuses to delete the admin's own account", async () => {
        expect(await deleteUser("a1", "a1")).toEqual({ ok: false, reason: "SELF" });
        expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it("refuses to delete an admin or a user that does not exist", async () => {
        vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ role: "ADMIN" } as never);
        expect(await deleteUser("a1", "a2")).toEqual({ ok: false, reason: "ADMIN_TARGET" });

        vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
        expect(await deleteUser("a1", "u9")).toEqual({ ok: false, reason: "NOT_FOUND" });

        expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it("deletes a student", async () => {
        vi.mocked(prisma.user.findUnique).mockResolvedValue({ role: "STUDENT" } as never);

        expect(await deleteUser("a1", "u1")).toEqual({ ok: true });
        expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: "u1" } });
    });
});

describe("getStatistics", () => {
    it("assembles the counts, with missing session statuses as zero", async () => {
        const NOW = new Date("2026-12-10T12:00:00.000Z");

        vi.mocked(prisma.user.count).mockImplementation((async (args?: { where?: Record<string, unknown> }) => {
            const where = args?.where ?? {};
            if (where.createdAt) return 3;
            if (where.suspended) return 2;
            if (where.subjects) return 8;
            if (where.plans) return 6;
            if (where.role === "ADMIN") return 1;
            if (where.role === "STUDENT") return 20;
            return 21;
        }) as never);
        vi.mocked(prisma.subject.count).mockResolvedValue(12);
        vi.mocked(prisma.session.groupBy).mockResolvedValue([
            { status: "DONE", _count: { _all: 5 } },
            { status: "MISSED", _count: { _all: 2 } },
        ] as never);
        vi.mocked(prisma.textAnalysis.count).mockImplementation((async (args?: { where?: Record<string, unknown> }) => {
            const where = args?.where ?? {};
            if (where.status === "SUCCESS") return 9;
            if (where.status === "FAILED") return 1;
            return 4;
        }) as never);
        vi.mocked(prisma.user.findMany).mockResolvedValue([
            { createdAt: new Date("2026-12-10T08:00:00.000Z") },
            { createdAt: new Date("2026-12-09T08:00:00.000Z") },
            { createdAt: new Date("2026-12-10T09:00:00.000Z") },
        ] as never);

        const stats = await getStatistics(NOW);

        expect(stats.users).toEqual({
            total: 21,
            students: 20,
            admins: 1,
            suspended: 2,
            newLast7Days: 3,
            withSubjects: 8,
            withPlan: 6,
        });
        expect(stats.subjects).toEqual({ total: 12 });
        expect(stats.sessions).toEqual({ total: 7, planned: 0, done: 5, missed: 2 });
        expect(stats.analyses).toEqual({ total: 10, successful: 9, failed: 1, last7Days: 4, successRate: 90 });
        expect(stats.signupsPerDay).toHaveLength(14);
        expect(stats.signupsPerDay.at(-1)).toEqual({ date: "2026-12-10", count: 2 });
        expect(stats.signupsPerDay.at(-2)).toEqual({ date: "2026-12-09", count: 1 });
    });
});