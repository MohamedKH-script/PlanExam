import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/services/plans.service", () => ({ rebuildPlan: vi.fn(), listSessions: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { listSessions, rebuildPlan } from "@/lib/services/plans.service";
import { POST } from "@/app/api/plans/generate/route";
import { GET } from "@/app/api/sessions/route";

const user = { id: "u1", firstName: "Mohamed", lastName: "Khaldi", email: "m@x.com", role: "STUDENT" as const };

const row = {
    id: "s1",
    subjectId: "sub1",
    start: new Date("2026-12-07T09:00:00Z"),
    end: new Date("2026-12-07T11:00:00Z"),
    status: "PLANNED" as const,
    planId: "p1",
    subject: { name: "Java Programming", color: "#1F6F8B" },
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/plans/generate", () => {
    it("answers 401 when nobody is logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        const res = await POST();

        expect(res.status).toBe(401);
        expect(rebuildPlan).not.toHaveBeenCalled();
    });

    it("builds the plan of the logged-in user", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(rebuildPlan).mockResolvedValue({ ok: true, created: 1, kept: 0, removed: 0 });
        vi.mocked(listSessions).mockResolvedValue([row] as never);

        const res = await POST();

        expect(res.status).toBe(200);
        expect(rebuildPlan).toHaveBeenCalledWith("u1");
        expect(listSessions).toHaveBeenCalledWith("u1");
    });

    it("returns a summary and the sessions as plain JSON", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(rebuildPlan).mockResolvedValue({ ok: true, created: 1, kept: 2, removed: 3 });
        vi.mocked(listSessions).mockResolvedValue([row] as never);

        const body = await (await POST()).json();

        expect(body.summary).toEqual({ created: 1, kept: 2, removed: 3 });
        expect(body.sessions).toEqual([
            {
                id: "s1",
                subjectId: "sub1",
                subjectName: "Java Programming",
                color: "#1F6F8B",
                start: "2026-12-07T09:00:00.000Z",
                end: "2026-12-07T11:00:00.000Z",
                status: "PLANNED",
            },
        ]);
    });

    it("answers 422 with a clear message when there are no subjects", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(rebuildPlan).mockResolvedValue({ ok: false, reason: "NO_SUBJECTS" });

        const res = await POST();

        expect(res.status).toBe(422);
        const body = await res.json();
        expect(body.reason).toBe("NO_SUBJECTS");
        expect(body.error).toContain("subject");
        expect(listSessions).not.toHaveBeenCalled();
    });

    it("answers 422 with a clear message when there is no availability", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(rebuildPlan).mockResolvedValue({ ok: false, reason: "NO_AVAILABILITY" });

        const res = await POST();

        expect(res.status).toBe(422);
        const body = await res.json();
        expect(body.reason).toBe("NO_AVAILABILITY");
        expect(body.error).toContain("availability");
    });

    it("answers 500 without leaking details when something crashes", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(rebuildPlan).mockRejectedValue(new Error("secret database detail"));

        const res = await POST();

        expect(res.status).toBe(500);
        expect(JSON.stringify(await res.json())).not.toContain("secret database detail");
    });
});

describe("GET /api/sessions", () => {
    it("answers 401 when nobody is logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        expect((await GET()).status).toBe(401);
        expect(listSessions).not.toHaveBeenCalled();
    });

    it("lists the sessions of the logged-in user", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(listSessions).mockResolvedValue([row] as never);

        const res = await GET();

        expect(res.status).toBe(200);
        expect(listSessions).toHaveBeenCalledWith("u1");
        const body = await res.json();
        expect(body.sessions).toHaveLength(1);
        expect(body.sessions[0].subjectName).toBe("Java Programming");
        expect(body.sessions[0].start).toBe("2026-12-07T09:00:00.000Z");
    });

    it("never exposes the plan id or the user id", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(listSessions).mockResolvedValue([row] as never);

        const body = await (await GET()).json();

        expect(JSON.stringify(body)).not.toContain("planId");
        expect(JSON.stringify(body)).not.toContain("userId");
    });

    it("answers 500 without leaking details when something crashes", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(listSessions).mockRejectedValue(new Error("secret database detail"));

        const res = await GET();

        expect(res.status).toBe(500);
        expect(JSON.stringify(await res.json())).not.toContain("secret database detail");
    });
});
