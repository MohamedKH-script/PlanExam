import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { GET } from "@/app/api/me/route";

beforeEach(() => {
    vi.clearAllMocks();
});

describe("GET /api/me", () => {
    it("answers 401 when nobody is logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        const response = await GET();

        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: "Not authenticated" });
    });

    it("answers 200 with the current user", async () => {
        const user = { id: "u1", firstName: "Mohamed", lastName: "Khaldi", email: "mohamed@example.com", role: "STUDENT" as const };
        vi.mocked(getCurrentUser).mockResolvedValue(user);

        const response = await GET();

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ user });
    });
});