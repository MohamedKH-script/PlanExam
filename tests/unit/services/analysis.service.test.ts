import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: {
        textAnalysis: { count: vi.fn(), create: vi.fn(), findFirst: vi.fn() },
        subject: { findMany: vi.fn(), update: vi.fn(), create: vi.fn() },
        availability: { deleteMany: vi.fn(), createMany: vi.fn() },
        $transaction: vi.fn(),
    },
}));
vi.mock("@/lib/analysis/analyzer", () => ({ requestAnalysis: vi.fn() }));

import { prisma } from "@/lib/db/prisma";
import { requestAnalysis } from "@/lib/analysis/analyzer";
import { MAX_ANALYSES_PER_HOUR, analyzeText, applyAnalysis, getAnalysis } from "@/lib/services/analysis.service";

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

describe("applyAnalysis", () => {
    const date = new Date("2026-12-22T00:00:00.000Z");
    const subject = (name: string) => ({ name, coefficient: 4, difficulty: 5, examDate: date });
    const slot = { dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 };

    beforeEach(() => {
        vi.mocked(prisma.subject.findMany).mockResolvedValue([] as never);
        vi.mocked(prisma.subject.update).mockReturnValue("update" as never);
        vi.mocked(prisma.subject.create).mockReturnValue("create" as never);
        vi.mocked(prisma.availability.deleteMany).mockReturnValue("delete" as never);
        vi.mocked(prisma.availability.createMany).mockReturnValue("createMany" as never);
        vi.mocked(prisma.$transaction).mockResolvedValue([] as never);
    });

    it("creates new subjects with the first palette colors the user is not using", async () => {
        vi.mocked(prisma.subject.findMany).mockResolvedValue([{ id: "s0", name: "Law", color: "#FEE2E2" }] as never);

        const result = await applyAnalysis("u1", { subjects: [subject("Maths"), subject("Stats")], availability: [] });

        expect(result).toEqual({ created: 2, updated: 0, availabilitySaved: false });
        expect(prisma.subject.create).toHaveBeenNthCalledWith(1, {
            data: { userId: "u1", name: "Maths", coefficient: 4, difficulty: 5, examDate: date, color: "#E0F2FE" },
        });
        expect(prisma.subject.create).toHaveBeenNthCalledWith(2, {
            data: { userId: "u1", name: "Stats", coefficient: 4, difficulty: 5, examDate: date, color: "#ECFCCB" },
        });
    });

    it("updates an existing subject with the same name, ignoring case, instead of duplicating it", async () => {
        vi.mocked(prisma.subject.findMany).mockResolvedValue([{ id: "s1", name: "Maths", color: "#FEE2E2" }] as never);

        const result = await applyAnalysis("u1", { subjects: [subject("maths")], availability: [] });

        expect(result).toEqual({ created: 0, updated: 1, availabilitySaved: false });
        expect(prisma.subject.create).not.toHaveBeenCalled();
        expect(prisma.subject.update).toHaveBeenCalledWith({
            where: { id: "s1" },
            data: { name: "maths", coefficient: 4, difficulty: 5, examDate: date },
        });
    });

    it("replaces the availability when slots are given", async () => {
        const result = await applyAnalysis("u1", { subjects: [], availability: [slot] });

        expect(result.availabilitySaved).toBe(true);
        expect(prisma.availability.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
        expect(prisma.availability.createMany).toHaveBeenCalledWith({ data: [{ ...slot, userId: "u1" }] });
        expect(prisma.$transaction).toHaveBeenCalledWith(["delete", "createMany"]);
    });

    it("leaves the current availability alone when none is given", async () => {
        await applyAnalysis("u1", { subjects: [subject("Maths")], availability: [] });

        expect(prisma.availability.deleteMany).not.toHaveBeenCalled();
        expect(prisma.availability.createMany).not.toHaveBeenCalled();
    });

    it("does everything in one transaction", async () => {
        await applyAnalysis("u1", { subjects: [subject("Maths")], availability: [slot] });

        expect(prisma.$transaction).toHaveBeenCalledTimes(1);
        expect(prisma.$transaction).toHaveBeenCalledWith(["create", "delete", "createMany"]);
    });
});