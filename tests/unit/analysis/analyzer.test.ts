import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));

vi.mock("@google/genai", () => {
    const GoogleGenAI = vi.fn(function (this: { models: { generateContent: typeof generateContent } }) {
        this.models = { generateContent };
    });
    return { GoogleGenAI };
});

import { AnalyzerError, buildSystemPrompt, requestAnalysis } from "@/lib/analysis/analyzer";

const empty = { subjects: [], availability: [], assumptions: [] };
const reply = (value: unknown) => ({ text: JSON.stringify(value) });

beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("ANALYSIS_MODEL", "");
    vi.stubEnv("ANALYSIS_FALLBACK_MODEL", "");
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

describe("buildSystemPrompt", () => {
    it("tells the model today's date and weekday, and the day numbering", () => {
        const prompt = buildSystemPrompt("2026-12-10");
        expect(prompt).toContain("Today is 2026-12-10 (Thursday)");
        expect(prompt).toContain("0 = Monday");
        expect(prompt).toContain("evenings");
    });
});

describe("requestAnalysis", () => {
    it("asks for JSON, with today's date in the instructions and the student's text as input", async () => {
        generateContent.mockResolvedValue(reply(empty));

        await requestAnalysis("I have maths on Friday", "2026-12-10");

        expect(generateContent).toHaveBeenCalledWith(
            expect.objectContaining({
                model: "gemini-3.5-flash-lite",
                contents: expect.stringContaining("I have maths on Friday"),
                config: expect.objectContaining({
                    responseMimeType: "application/json",
                    systemInstruction: expect.stringContaining("2026-12-10 (Thursday)"),
                }),
            }),
        );
    });

    it("uses the model from ANALYSIS_MODEL when set", async () => {
        vi.stubEnv("ANALYSIS_MODEL", "some-other-model");
        generateContent.mockResolvedValue(reply(empty));

        await requestAnalysis("I have maths on Friday", "2026-12-10");

        expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({ model: "some-other-model" }));
    });

    it("turns 'not stated' values (0 and an empty date) into null", async () => {
        generateContent.mockResolvedValue(
            reply({
                subjects: [
                    { name: "Maths", coefficient: 4, difficulty: 5, examDate: "2026-12-22" },
                    { name: "Law", coefficient: 0, difficulty: 0, examDate: "" },
                ],
                availability: [{ dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 }],
                assumptions: ["evenings = 18:00-22:00"],
            }),
        );

        expect(await requestAnalysis("text", "2026-12-10")).toEqual({
            subjects: [
                { name: "Maths", coefficient: 4, difficulty: 5, examDate: "2026-12-22" },
                { name: "Law", coefficient: null, difficulty: null, examDate: null },
            ],
            availability: [{ dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 }],
            assumptions: ["evenings = 18:00-22:00"],
        });
    });

    it("fails without an API key, and never calls the model", async () => {
        vi.stubEnv("GEMINI_API_KEY", "");

        await expect(requestAnalysis("text", "2026-12-10")).rejects.toBeInstanceOf(AnalyzerError);
        expect(generateContent).not.toHaveBeenCalled();
    });

    it("fails when the model returns no text", async () => {
        generateContent.mockResolvedValue({ text: "" });
        await expect(requestAnalysis("text", "2026-12-10")).rejects.toBeInstanceOf(AnalyzerError);
    });

    it("fails when the answer is not valid JSON", async () => {
        generateContent.mockResolvedValue({ text: "Sorry, I can't help" });
        await expect(requestAnalysis("text", "2026-12-10")).rejects.toBeInstanceOf(AnalyzerError);
    });

    it("fails when the JSON has the wrong shape", async () => {
        generateContent.mockResolvedValue(reply({ subjects: "none" }));
        await expect(requestAnalysis("text", "2026-12-10")).rejects.toBeInstanceOf(AnalyzerError);
    });

    it("gives up when the model takes too long", async () => {
        vi.useFakeTimers();
        generateContent.mockReturnValue(new Promise(() => {}));

        const pending = expect(requestAnalysis("text", "2026-12-10")).rejects.toBeInstanceOf(AnalyzerError);
        await vi.advanceTimersByTimeAsync(20_001);
        await pending;
    });
});