import { prisma } from "@/lib/db/prisma";
import { replanFuture } from "@/lib/engine/replan";
import type { AvailabilitySlot, ExistingSession, Subject } from "@/lib/engine/types";

const withSubject = { subject: { select: { name: true, color: true } } } as const;

export type RebuildResult =
    | { ok: true; created: number; kept: number; removed: number }
    | { ok: false; reason: "NO_SUBJECTS" | "NO_AVAILABILITY" };

// Every session of the user, oldest first, with the name and color of its subject.
export function listSessions(userId: string) {
    return prisma.session.findMany({
        where: { plan: { userId } },
        include: withSubject,
        orderBy: { start: "asc" },
    });
}


export async function rebuildPlan(userId: string, today: Date = new Date()): Promise<RebuildResult> {
    const [subjectRows, availabilityRows, existingPlan] = await Promise.all([
        prisma.subject.findMany({ where: { userId } }),
        prisma.availability.findMany({ where: { userId } }),
        prisma.plan.findFirst({
            where: { userId },
            orderBy: { createdAt: "desc" },
            include: { sessions: true },
        }),
    ]);

    if (subjectRows.length === 0) return { ok: false, reason: "NO_SUBJECTS" };
    if (availabilityRows.length === 0) return { ok: false, reason: "NO_AVAILABILITY" };

    const subjects: Subject[] = subjectRows.map((row) => ({
        id: row.id,
        name: row.name,
        coefficient: row.coefficient,
        difficulty: row.difficulty,
        examDate: row.examDate,
    }));
    const availability: AvailabilitySlot[] = availabilityRows.map((row) => ({
        dayOfWeek: row.dayOfWeek,
        startMinutes: row.startMinutes,
        endMinutes: row.endMinutes,
    }));
    const existing: ExistingSession[] = (existingPlan?.sessions ?? []).map((row) => ({
        id: row.id,
        subjectId: row.subjectId,
        start: row.start,
        end: row.end,
        status: row.status,
    }));

    const { kept, created } = replanFuture({ subjects, availability, today, existing });


    const keptIds = new Set(kept.map((session) => session.id));
    const removedIds = existing.filter((session) => !keptIds.has(session.id)).map((session) => session.id);

    const plan = existingPlan ?? (await prisma.plan.create({ data: { userId } }));

    // One transaction: either the old future sessions are replaced by the new ones, or nothing changes.
    await prisma.$transaction([
        prisma.session.deleteMany({ where: { planId: plan.id, id: { in: removedIds } } }),
        prisma.session.createMany({
            data: created.map((session) => ({
                planId: plan.id,
                subjectId: session.subjectId,
                start: session.start,
                end: session.end,
            })),
        }),
    ]);

    return { ok: true, created: created.length, kept: kept.length, removed: removedIds.length };
}
