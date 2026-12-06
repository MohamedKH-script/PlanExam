import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: { textAnalysis: { count: vi.fn(), create: vi.fn(), findFirst: vi.fn() } },
}));
vi.mock("@/lib/analysis/analyzer", () => ({ requestAnalysis: vi.fn() }));

import { prisma } from "@/lib/db/prisma";
import { requestAnalysis } from "@/lib/analysis/analyzer";
import { MAX_ANALYSES_PER_HOUR, analyzeText, getAnalysis } from "@/lib/services/analysis.service";

const NOW = new Date("2026-12-10T12:00:00.000Z");

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("analyzeText", () => {
    it("refuses without calling the model when the hourly limit is reached", async () => {
        vi.mocked(prisma.textAnalysis.count).mockResolvedValue(MAX_ANALYSES_PER_HOUR);

        const outcome = await analyzeText("u1", "some long enough text", NOW);

        expect(outcome).toEqual({ ok: false, reason: "RATE_LIMITED" });
        expect(requestAnalysis).not.toHaveBeenCalled();
        expect(prisma.textAnalysis.create).not.toHaveBeenCalled();
    });

    it("counts only the analyses of the last hour", async () => {
        vi.mocked(prisma.textAnalysis.count).mockResolvedValue(MAX_ANALYSES_PER_HOUR);

        await analyzeText("u1", "some long enough text", NOW);

        expect(prisma.textAnalysis.count).toHaveBeenCalledWith({
            where: { userId: "u1", createdAt: { gte: new Date("2026-12-10T11:00:00.000Z") } },
        });
    });

    it("cleans the model's answer, stores it and returns it", async () => {
        vi.mocked(prisma.textAnalysis.count).mockResolvedValue(0);
        vi.mocked(requestAnalysis).mockResolvedValue({
            subjects: [{ name: " Maths ", coefficient: 4, difficulty: 5, examDate: "2026-12-22" }],
            availability: [{ dayOfWeek: 0, startMinutes: 1110, endMinutes: 1350 }],
            assumptions: ["evenings = 18:00-22:00"],
        });
        vi.mocked(prisma.textAnalysis.create).mockResolvedValue({ id: "a1" } as never);

        const outcome = await analyzeText("u1", "I have maths on 22 December", NOW);

        expect(requestAnalysis).toHaveBeenCalledWith("I have maths on 22 December", "2026-12-10");
        expect(outcome).toEqual({
            ok: true,
            analysis: {
                id: "a1",
                result: {
                    subjects: [{ name: "Maths", coefficient: 4, difficulty: 5, examDate: "2026-12-22" }],
                    availability: [{ dayOfWeek: 0, startMinutes: 1140, endMinutes: 1320 }],
                    assumptions: ["evenings = 18:00-22:00"],
                },
                assumptions: ["evenings = 18:00-22:00"],
            },
        });
        expect(prisma.textAnalysis.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    userId: "u1",
                    rawText: "I have maths on 22 December",
                    status: "SUCCESS",
                }),
            }),
        );
    });

    it("records a failed attempt and reports FAILED when the model call fails", async () => {
        vi.mocked(prisma.textAnalysis.count).mockResolvedValue(0);
        vi.mocked(requestAnalysis).mockRejectedValue(new Error("boom"));
        vi.mocked(prisma.textAnalysis.create).mockResolvedValue({ id: "a2" } as never);

        const outcome = await analyzeText("u1", "some long enough text", NOW);

        expect(outcome).toEqual({ ok: false, reason: "FAILED" });
        expect(prisma.textAnalysis.create).toHaveBeenCalledWith({
            data: { userId: "u1", rawText: "some long enough text", status: "FAILED", assumptions: [] },
        });
    });
});

describe("getAnalysis", () => {
    const stored = {
        subjects: [{ name: "Maths", coefficient: 4, difficulty: 5, examDate: "2026-12-22" }],
        availability: [{ dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 }],
        assumptions: [],
    };

    it("looks only for the user's own successful analyses", async () => {
        vi.mocked(prisma.textAnalysis.findFirst).mockResolvedValue(null);

        expect(await getAnalysis("u1", "a1")).toBeNull();
        expect(prisma.textAnalysis.findFirst).toHaveBeenCalledWith(
            expect.objectContaining({ where: { id: "a1", userId: "u1", status: "SUCCESS" } }),
        );
    });

    it("returns the stored result", async () => {
        vi.mocked(prisma.textAnalysis.findFirst).mockResolvedValue({ id: "a1", rawText: "text", result: stored } as never);

        expect(await getAnalysis("u1", "a1")).toEqual({ id: "a1", rawText: "text", result: stored });
    });

    it("returns null when the stored JSON is malformed", async () => {
        vi.mocked(prisma.textAnalysis.findFirst).mockResolvedValue({ id: "a1", rawText: "text", result: { subjects: "bad" } } as never);

        expect(await getAnalysis("u1", "a1")).toBeNull();
    });
});