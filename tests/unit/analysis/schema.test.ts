import { describe, it, expect } from "vitest";
import { normalizeAnalysis, rawAnalysisSchema, analysisResultSchema, type RawAnalysis } from "@/lib/analysis/schema";

const TODAY = "2026-12-10";

function raw(overrides: Partial<RawAnalysis> = {}): RawAnalysis {
    return { subjects: [], availability: [], assumptions: [], ...overrides };
}

describe("rawAnalysisSchema", () => {
    it("accepts nulls for the optional subject fields", () => {
        const result = rawAnalysisSchema.safeParse({
            subjects: [{ name: "Maths", coefficient: null, difficulty: null, examDate: null }],
            availability: [],
            assumptions: [],
        });
        expect(result.success).toBe(true);
    });

    it("rejects an answer with a missing list", () => {
        expect(rawAnalysisSchema.safeParse({ subjects: [] }).success).toBe(false);
    });
});

describe("normalizeAnalysis: subjects", () => {
    it("tidies the name, fills defaults and says so in the assumptions", () => {
        const result = normalizeAnalysis(
            raw({
                subjects: [{ name: "  Maths  ", coefficient: null, difficulty: null, examDate: "2026-12-17" }],
                assumptions: ["evenings = 18:00-22:00"],
            }),
            TODAY,
        );
        expect(result.subjects).toEqual([
            { name: "Maths", coefficient: 1, difficulty: 3, examDate: "2026-12-17" },
        ]);
        expect(result.assumptions).toEqual([
            "evenings = 18:00-22:00",
            "No coefficient given for Maths: assumed 1.",
            "No difficulty given for Maths: assumed 3 out of 5.",
        ]);
    });

    it("rounds and clamps coefficient and difficulty", () => {
        const result = normalizeAnalysis(
            raw({
                subjects: [
                    { name: "A", coefficient: 50, difficulty: 9, examDate: "2026-12-17" },
                    { name: "B", coefficient: 0.4, difficulty: 2.6, examDate: "2026-12-17" },
                ],
            }),
            TODAY,
        );
        expect(result.subjects.map((s) => [s.coefficient, s.difficulty])).toEqual([[20, 5], [1, 3]]);
    });

    it("drops duplicate names, ignoring case, and empty names", () => {
        const result = normalizeAnalysis(
            raw({
                subjects: [
                    { name: "Maths", examDate: "2026-12-17" },
                    { name: "maths", examDate: "2026-12-18" },
                    { name: "   ", examDate: "2026-12-19" },
                ],
            }),
            TODAY,
        );
        expect(result.subjects.map((s) => s.name)).toEqual(["Maths"]);
    });

    it("leaves a missing, past or impossible exam date empty and explains why", () => {
        const result = normalizeAnalysis(
            raw({
                subjects: [
                    { name: "None" },
                    { name: "Past", examDate: "2026-12-01" },
                    { name: "Nonsense", examDate: "2026-13-45" },
                    { name: "Today", examDate: TODAY },
                ],
            }),
            TODAY,
        );
        expect(result.subjects.map((s) => s.examDate)).toEqual([null, null, null, TODAY]);
        expect(result.assumptions).toContain("No exam date found for None.");
        expect(result.assumptions.some((a) => a.includes("Past") && a.includes("in the past"))).toBe(true);
        expect(result.assumptions.some((a) => a.includes("Nonsense") && a.includes("could not be understood"))).toBe(true);
    });

    it("keeps at most 20 subjects", () => {
        const subjects = Array.from({ length: 25 }, (_, i) => ({ name: `S${i}`, examDate: "2026-12-17" }));
        expect(normalizeAnalysis(raw({ subjects }), TODAY).subjects).toHaveLength(20);
    });
});

describe("normalizeAnalysis: availability", () => {
    const slot = (dayOfWeek: number, startMinutes: number, endMinutes: number) => ({ dayOfWeek, startMinutes, endMinutes });
    const run = (...slots: ReturnType<typeof slot>[]) => normalizeAnalysis(raw({ availability: slots }), TODAY).availability;

    it("rounds inward to whole hours, never claiming time that was not offered", () => {
        // 18:30 to 22:30 becomes 19:00 to 22:00
        expect(run(slot(0, 1110, 1350))).toEqual([slot(0, 1140, 1320)]);
    });

    it("keeps slots inside the grid's 06:00 to 24:00 range", () => {
        expect(run(slot(1, 300, 1500))).toEqual([slot(1, 360, 1440)]);
    });

    it("drops slots shorter than an hour, and keeps exactly an hour", () => {
        expect(run(slot(0, 1080, 1139))).toEqual([]);
        expect(run(slot(0, 1080, 1170))).toEqual([slot(0, 1080, 1140)]);
    });

    it("drops invalid days and non-numbers", () => {
        expect(run(slot(7, 1080, 1200), slot(-1, 1080, 1200), slot(Number.NaN, 1080, 1200))).toEqual([]);
    });

    it("merges overlapping and touching slots, and orders by day then time", () => {
        expect(run(slot(2, 700, 900), slot(2, 600, 720), slot(1, 840, 960), slot(1, 960, 1080), slot(1, 360, 480))).toEqual([
            slot(1, 360, 480),
            slot(1, 840, 1080),
            slot(2, 600, 900),
        ]);
    });
});

describe("normalizeAnalysis: assumptions", () => {
    it("trims, drops empty and duplicate sentences", () => {
        const result = normalizeAnalysis(raw({ assumptions: [" evenings = 18:00-22:00 ", "", "evenings = 18:00-22:00"] }), TODAY);
        expect(result.assumptions).toEqual(["evenings = 18:00-22:00"]);
    });


});
describe("analysisResultSchema", () => {
    it("accepts a normalized result, including a missing exam date", () => {
        const result = analysisResultSchema.safeParse({
            subjects: [{ name: "Maths", coefficient: 4, difficulty: 5, examDate: null }],
            availability: [{ dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 }],
            assumptions: ["evenings = 18:00-22:00"],
        });
        expect(result.success).toBe(true);
    });

    it("rejects malformed stored data", () => {
        expect(analysisResultSchema.safeParse({ subjects: "bad" }).success).toBe(false);
    });
});