import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/services/sessions.service", () => ({ updateSessionStatus: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { updateSessionStatus } from "@/lib/services/sessions.service";
import { PATCH } from "@/app/api/sessions/[id]/route";

const user = { id: "u1", firstName: "Camille", lastName: "D", email: "c@x.com", role: "STUDENT" as const };
const ctx = { params: Promise.resolve({ id: "s1" }) };

function patch(body: unknown) {
    return new Request("http://localhost/api/sessions/s1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe("PATCH /api/sessions/[id]", () => {
    it("returns 401 when not logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        expect((await PATCH(patch({ status: "DONE" }), ctx)).status).toBe(401);
    });

    it("returns 400 for an unknown status and saves nothing", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        expect((await PATCH(patch({ status: "FINISHED" }), ctx)).status).toBe(400);
        expect(updateSessionStatus).not.toHaveBeenCalled();
    });

    it("returns 404 when the session is not the user's", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(updateSessionStatus).mockResolvedValue(null);
        expect((await PATCH(patch({ status: "DONE" }), ctx)).status).toBe(404);
    });

    it("updates the status and returns the session as the browser sees it", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(updateSessionStatus).mockResolvedValue({
            id: "s1",
            subjectId: "sub1",
            start: new Date("2026-12-14T21:00:00Z"),
            end: new Date("2026-12-14T23:00:00Z"),
            status: "DONE",
            subject: { name: "Maths", color: "#FEE2E2" },
        } as never);

        const res = await PATCH(patch({ status: "DONE" }), ctx);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            session: {
                id: "s1",
                subjectId: "sub1",
                subjectName: "Maths",
                color: "#FEE2E2",
                start: "2026-12-14T21:00:00.000Z",
                end: "2026-12-14T23:00:00.000Z",
                status: "DONE",
            },
        });
        expect(updateSessionStatus).toHaveBeenCalledWith("u1", "s1", { status: "DONE" });
    });
});