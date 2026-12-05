import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/services/availability.service", () => ({
    listAvailabilities: vi.fn(),
    replaceAvailabilities: vi.fn(),
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { listAvailabilities, replaceAvailabilities } from "@/lib/services/availability.service";
import { GET, PUT } from "@/app/api/availabilities/route";

const user = { id: "u1", firstName: "Camille", lastName: "D", email: "c@x.com", role: "STUDENT" as const };
const slot = { dayOfWeek: 0, startMinutes: 1080, endMinutes: 1200 };

function put(body: unknown) {
    return new Request("http://localhost/api/availabilities", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe("GET /api/availabilities", () => {
    it("returns 401 when not logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        expect((await GET()).status).toBe(401);
    });

    it("lists the slots of the logged-in user", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(listAvailabilities).mockResolvedValue([slot] as never);
        const res = await GET();
        expect(res.status).toBe(200);
        expect(listAvailabilities).toHaveBeenCalledWith("u1");
        expect(await res.json()).toEqual({ slots: [slot] });
    });
});

describe("PUT /api/availabilities", () => {
    it("returns 401 when not logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        expect((await PUT(put({ slots: [] }))).status).toBe(401);
    });

    it("returns 400 for a body that is not JSON", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        expect((await PUT(put("not json"))).status).toBe(400);
    });

    it("returns 400 and saves nothing for an invalid slot", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        const res = await PUT(put({ slots: [{ ...slot, endMinutes: 1100 }] }));
        expect(res.status).toBe(400);
        expect(replaceAvailabilities).not.toHaveBeenCalled();
    });

    it("replaces the slots for the logged-in user", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(replaceAvailabilities).mockResolvedValue([slot] as never);
        const res = await PUT(put({ slots: [slot] }));
        expect(res.status).toBe(200);
        expect(replaceAvailabilities).toHaveBeenCalledWith("u1", { slots: [slot] });
    });
});