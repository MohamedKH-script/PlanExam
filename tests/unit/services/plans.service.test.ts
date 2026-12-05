import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: {
        subject: { findMany: vi.fn() },
        availability: { findMany: vi.fn() },
        plan: { findFirst: vi.fn(), create: vi.fn() },
        session: { findMany: vi.fn(), deleteMany: vi.fn(), createMany: vi.fn() },
        $transaction: vi.fn(),
    },
}));

import { prisma } from "@/lib/db/prisma";
import { listSessions, rebuildPlan } from "@/lib/services/plans.service";

const db = prisma as unknown as {
    subject: { findMany: Mock };
    availability: { findMany: Mock };
    plan: { findFirst: Mock; create: Mock };
    session: { findMany: Mock; deleteMany: Mock; createMany: Mock };
    $transaction: Mock;
};

const TODAY = new Date("2026-12-05T10:00:00Z"); // a Saturday; the plan starts on Sunday Dec 6

// Every day, 09:00-13:00: two 2-hour blocks per day.
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, startMinutes: 540, endMinutes: 780 }));

function subject(id: string, examDate: string) {
    return { id, name: `Subject ${id}`, color: "#1F6F8B", coefficient: 2, difficulty: 2, examDate: new Date(examDate), userId: "u1" };
}

function session(id: string, subjectId: string, start: string, status: "PLANNED" | "DONE" | "MISSED") {
    const startDate = new Date(start);
    return { id, subjectId, planId: "p1", start: startDate, end: new Date(startDate.getTime() + 2 * 3600 * 1000), status };
}

beforeEach(() => {
    vi.resetAllMocks();
    db.$transaction.mockImplementation(async (operations: Promise<unknown>[]) => Promise.all(operations));
    db.session.deleteMany.mockResolvedValue({ count: 0 });
    db.session.createMany.mockResolvedValue({ count: 0 });
    db.plan.create.mockResolvedValue({ id: "p-new" });
});

function givenData(options: { subjects?: unknown[]; availability?: unknown[]; plan?: unknown }) {
    db.subject.findMany.mockResolvedValue(options.subjects ?? [subject("A", "2026-12-20"), subject("B", "2026-12-20")]);
    db.availability.findMany.mockResolvedValue(options.availability ?? EVERY_DAY);
    db.plan.findFirst.mockResolvedValue(options.plan ?? null);
}

describe("rebuildPlan: nothing to plan with", () => {
    it("says so when the user has no subjects, and writes nothing", async () => {
        givenData({ subjects: [] });

        expect(await rebuildPlan("u1", TODAY)).toEqual({ ok: false, reason: "NO_SUBJECTS" });
        expect(db.plan.create).not.toHaveBeenCalled();
        expect(db.$transaction).not.toHaveBeenCalled();
    });

    it("says so when the user has no availability, and writes nothing", async () => {
        givenData({ availability: [] });

        expect(await rebuildPlan("u1", TODAY)).toEqual({ ok: false, reason: "NO_AVAILABILITY" });
        expect(db.plan.create).not.toHaveBeenCalled();
        expect(db.$transaction).not.toHaveBeenCalled();
    });

    it("succeeds with zero new sessions when every exam has passed", async () => {
        givenData({ subjects: [subject("A", "2026-11-20")] });

        expect(await rebuildPlan("u1", TODAY)).toEqual({ ok: true, created: 0, kept: 0, removed: 0 });
    });
});

describe("rebuildPlan: the first plan", () => {
    it("creates the plan for the user and saves the new sessions in it", async () => {
        givenData({});

        const result = await rebuildPlan("u1", TODAY);

        expect(db.plan.create).toHaveBeenCalledWith({ data: { userId: "u1" } });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.created).toBeGreaterThan(0);
        expect(result.kept).toBe(0);
        expect(result.removed).toBe(0);

        const data = db.session.createMany.mock.calls[0][0].data;
        expect(data).toHaveLength(result.created);
        for (const row of data) {
            expect(row.planId).toBe("p-new");
            expect(["A", "B"]).toContain(row.subjectId);
            expect(row.start).toBeInstanceOf(Date);
            expect(row.end).toBeInstanceOf(Date);
        }
    });

    it("starts every new session as planned (no status is sent, the default applies)", async () => {
        givenData({});

        await rebuildPlan("u1", TODAY);

        for (const row of db.session.createMany.mock.calls[0][0].data) {
            expect(row).not.toHaveProperty("status");
        }
    });

    it("only plans from tomorrow on", async () => {
        givenData({});

        await rebuildPlan("u1", TODAY);

        const cutoff = new Date("2026-12-06T00:00:00Z").getTime();
        for (const row of db.session.createMany.mock.calls[0][0].data) {
            expect(row.start.getTime()).toBeGreaterThanOrEqual(cutoff);
        }
    });

    it("saves the new sessions in the same transaction as the deletion", async () => {
        givenData({});

        await rebuildPlan("u1", TODAY);

        expect(db.$transaction).toHaveBeenCalledTimes(1);
        expect(db.$transaction.mock.calls[0][0]).toHaveLength(2);
    });
});

describe("rebuildPlan: rebuilding an existing plan (RG-07)", () => {
    const sessions = [
        session("done-past", "A", "2026-12-03T09:00:00Z", "DONE"),
        session("missed-past", "A", "2026-12-04T09:00:00Z", "MISSED"),
        session("planned-today", "B", "2026-12-05T09:00:00Z", "PLANNED"), // started before tomorrow: frozen
        session("planned-future", "B", "2026-12-08T09:00:00Z", "PLANNED"), // gets replaced
        session("done-future", "A", "2026-12-09T09:00:00Z", "DONE"), // studied in advance: kept
    ];

    it("reuses the plan the user already has", async () => {
        givenData({ plan: { id: "p1", sessions } });

        await rebuildPlan("u1", TODAY);

        expect(db.plan.create).not.toHaveBeenCalled();
        for (const row of db.session.createMany.mock.calls[0][0].data) expect(row.planId).toBe("p1");
    });

    it("replaces only the future planned sessions", async () => {
        givenData({ plan: { id: "p1", sessions } });

        const result = await rebuildPlan("u1", TODAY);

        expect(db.session.deleteMany).toHaveBeenCalledWith({ where: { planId: "p1", id: { in: ["planned-future"] } } });
        expect(result).toMatchObject({ ok: true, kept: 4, removed: 1 });
    });

    it("never deletes a session that is done or missed, or that already started", async () => {
        givenData({ plan: { id: "p1", sessions } });

        await rebuildPlan("u1", TODAY);

        const deleted: string[] = db.session.deleteMany.mock.calls[0][0].where.id.in;
        for (const id of ["done-past", "missed-past", "planned-today", "done-future"]) {
            expect(deleted).not.toContain(id);
        }
    });

    it("does not plan a new session on top of a kept one", async () => {
        givenData({ plan: { id: "p1", sessions } });

        await rebuildPlan("u1", TODAY);

        const keptFuture = sessions.find((s) => s.id === "done-future")!;
        for (const row of db.session.createMany.mock.calls[0][0].data) {
            const overlaps = row.start < keptFuture.end && keptFuture.start < row.end;
            expect(overlaps).toBe(false);
        }
    });

    it("gives the time of missed sessions back to their subject", async () => {
        const allDone = [session("a1", "A", "2026-12-04T09:00:00Z", "DONE"), session("a2", "A", "2026-12-04T11:00:00Z", "DONE")];
        const allMissed = [session("a1", "A", "2026-12-04T09:00:00Z", "MISSED"), session("a2", "A", "2026-12-04T11:00:00Z", "MISSED")];
        const countA = () => db.session.createMany.mock.calls.at(-1)![0].data.filter((r: { subjectId: string }) => r.subjectId === "A").length;

        givenData({ plan: { id: "p1", sessions: allDone } });
        await rebuildPlan("u1", TODAY);
        const whenDone = countA();

        givenData({ plan: { id: "p1", sessions: allMissed } });
        await rebuildPlan("u1", TODAY);
        const whenMissed = countA();

        expect(whenMissed).toBeGreaterThan(whenDone);
    });
});

describe("rebuildPlan: only the user's own data", () => {
    it("reads the subjects, the availability and the plan of that user only", async () => {
        givenData({});

        await rebuildPlan("u42", TODAY);

        expect(db.subject.findMany).toHaveBeenCalledWith({ where: { userId: "u42" } });
        expect(db.availability.findMany).toHaveBeenCalledWith({ where: { userId: "u42" } });
        expect(db.plan.findFirst.mock.calls[0][0].where).toEqual({ userId: "u42" });
    });

    it("creates the plan for that user", async () => {
        givenData({});

        await rebuildPlan("u42", TODAY);

        expect(db.plan.create).toHaveBeenCalledWith({ data: { userId: "u42" } });
    });
});

describe("listSessions", () => {
    it("lists the sessions of that user only, oldest first, with the subject's name and color", async () => {
        db.session.findMany.mockResolvedValue([]);

        await listSessions("u7");

        expect(db.session.findMany).toHaveBeenCalledWith({
            where: { plan: { userId: "u7" } },
            include: { subject: { select: { name: true, color: true } } },
            orderBy: { start: "asc" },
        });
    });
});
