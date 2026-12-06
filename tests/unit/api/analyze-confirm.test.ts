import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/services/analysis.service", () => ({
    getAnalysis: vi.fn(),
    applyAnalysis: vi.fn(),
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { applyAnalysis, getAnalysis } from "@/lib/services/analysis.service";
import { POST } from "@/app/api/analyze/[id]/confirm/route";

const user = { id: "u1", firstName: "Camille", lastName: "D", email: "c@x.com", role: "STUDENT" as const };
const ctx = { params: Promise.resolve({ id: "a1" }) };
const analysis = { id: "a1", rawText: "text", result: { subjects: [], availability: [], assumptions: [] } };
const subject = { name: "Maths", coefficient: 4, difficulty: 5, examDate: "2026-12-22" };
const slot = { dayOfWeek: 0, startMinutes: 1080, endMinutes: 1320 };

function post(body: unknown) {
    return new Request("http://localhost/api/analyze/a1/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe("POST /api/analyze/[id]/confirm", () => {
    it("returns 401 when not logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        expect((await POST(post({ subjects: [subject], availability: [] }), ctx)).status).toBe(401);
    });

    it("returns 404 when the analysis is not the user's, and saves nothing", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(getAnalysis).mockResolvedValue(null);

        expect((await POST(post({ subjects: [subject], availability: [] }), ctx)).status).toBe(404);
        expect(getAnalysis).toHaveBeenCalledWith("u1", "a1");
        expect(applyAnalysis).not.toHaveBeenCalled();
    });

    it("returns 400 for duplicate names, an empty confirmation and invalid values", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(getAnalysis).mockResolvedValue(analysis as never);

        const bodies = [
            { subjects: [subject, { ...subject, name: "MATHS" }], availability: [] },
            { subjects: [], availability: [] },
            { subjects: [{ ...subject, difficulty: 9 }], availability: [] },
        ];
        for (const body of bodies) {
            expect((await POST(post(body), ctx)).status).toBe(400);
        }
        expect(applyAnalysis).not.toHaveBeenCalled();
    });

    it("saves the cleaned data and returns the counts", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(getAnalysis).mockResolvedValue(analysis as never);
        vi.mocked(applyAnalysis).mockResolvedValue({ created: 1, updated: 0, availabilitySaved: true });

        const res = await POST(post({ subjects: [{ ...subject, name: "  Maths  " }], availability: [slot] }), ctx);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ created: 1, updated: 0, availabilitySaved: true });
        expect(applyAnalysis).toHaveBeenCalledWith("u1", {
            subjects: [
                { name: "Maths", coefficient: 4, difficulty: 5, examDate: new Date("2026-12-22T00:00:00.000Z") },
            ],
            availability: [slot],
        });
    });
});