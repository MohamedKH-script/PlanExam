import { prisma } from "@/lib/db/prisma";
import { requestAnalysis } from "@/lib/analysis/analyzer";
import { analysisResultSchema, normalizeAnalysis, type AnalysisResult } from "@/lib/analysis/schema";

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