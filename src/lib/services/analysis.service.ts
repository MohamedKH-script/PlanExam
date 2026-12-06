import { prisma } from "@/lib/db/prisma";
import { requestAnalysis } from "@/lib/analysis/analyzer";
import { analysisResultSchema, normalizeAnalysis, type AnalysisResult } from "@/lib/analysis/schema";
import { pickSubjectColor } from "@/lib/colors";
import type { ConfirmAnalysisInput } from "@/lib/validators/confirm-analysis";

/** Failed attempts count too, so a broken key cannot be hammered. */
export const MAX_ANALYSES_PER_HOUR = 10;

export type StoredAnalysis = {
    id: string;
    result: AnalysisResult;
    assumptions: string[];
};

export type AnalyzeOutcome =
    | { ok: true; analysis: StoredAnalysis }
    | { ok: false; reason: "RATE_LIMITED" | "FAILED" };

export async function analyzeText(userId: string, text: string, now: Date = new Date()): Promise<AnalyzeOutcome> {
    const since = new Date(now.getTime() - 60 * 60 * 1000);
    const recent = await prisma.textAnalysis.count({ where: { userId, createdAt: { gte: since } } });
    if (recent >= MAX_ANALYSES_PER_HOUR) return { ok: false, reason: "RATE_LIMITED" };

    const today = now.toISOString().slice(0, 10);

    try {
        const raw = await requestAnalysis(text, today);
        const result = normalizeAnalysis(raw, today);

        const row = await prisma.textAnalysis.create({
            data: {
                userId,
                rawText: text,
                status: "SUCCESS",
                // Round-trips through JSON so Prisma accepts it as a Json value.
                result: JSON.parse(JSON.stringify(result)),
                assumptions: result.assumptions,
            },
            select: { id: true },
        });
        return { ok: true, analysis: { id: row.id, result, assumptions: result.assumptions } };
    } catch (error) {
        console.error("Text analysis failed", error);
        await prisma.textAnalysis.create({
            data: { userId, rawText: text, status: "FAILED", assumptions: [] },
        });
        return { ok: false, reason: "FAILED" };
    }
}

/** A successful analysis of this user, or null (also when it belongs to someone else or is malformed). */
export async function getAnalysis(userId: string, id: string) {
    const row = await prisma.textAnalysis.findFirst({
        where: { id, userId, status: "SUCCESS" },
        select: { id: true, rawText: true, result: true },
    });
    if (!row) return null;

    const parsed = analysisResultSchema.safeParse(row.result);
    if (!parsed.success) return null;

    return { id: row.id, rawText: row.rawText, result: parsed.data };
}

export type ApplyResult = { created: number; updated: number; availabilitySaved: boolean };

type Operation =
    | ReturnType<typeof prisma.subject.update>
    | ReturnType<typeof prisma.subject.create>
    | ReturnType<typeof prisma.availability.deleteMany>
    | ReturnType<typeof prisma.availability.createMany>;

/**
 * Saves what the student confirmed, in one transaction.
 * Subjects are matched by name (ignoring case): existing ones are updated, new ones created.
 * Availability is replaced only when slots are given, so describing just subjects keeps the current hours.
 */
export async function applyAnalysis(userId: string, input: ConfirmAnalysisInput): Promise<ApplyResult> {
    const existing = await prisma.subject.findMany({
        where: { userId },
        select: { id: true, name: true, color: true },
    });
    const idByName = new Map(existing.map((subject) => [subject.name.toLowerCase(), subject.id]));
    const usedColors = existing.map((subject) => subject.color);

    const operations: Operation[] = [];
    let created = 0;
    let updated = 0;

    for (const subject of input.subjects) {
        const { name, coefficient, difficulty, examDate } = subject;
        const existingId = idByName.get(name.toLowerCase());

        if (existingId) {
            operations.push(
                prisma.subject.update({ where: { id: existingId }, data: { name, coefficient, difficulty, examDate } }),
            );
            updated += 1;
        } else {
            const color = subject.color ?? pickSubjectColor(usedColors);
            usedColors.push(color);
            operations.push(
                prisma.subject.create({ data: { userId, name, coefficient, difficulty, examDate, color } }),
            );
            created += 1;
        }
    }

    const availabilitySaved = input.availability.length > 0;
    if (availabilitySaved) {
        operations.push(prisma.availability.deleteMany({ where: { userId } }));
        operations.push(
            prisma.availability.createMany({ data: input.availability.map((slot) => ({ ...slot, userId })) }),
        );
    }

    if (operations.length > 0) await prisma.$transaction(operations);
    return { created, updated, availabilitySaved };
}