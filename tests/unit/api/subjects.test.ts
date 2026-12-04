import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/services/subjects.service", () => ({
    listSubjects: vi.fn(),
    createSubject: vi.fn(),
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { createSubject, listSubjects } from "@/lib/services/subjects.service";
import { GET, POST } from "@/app/api/subjects/route";

const user = { id: "u1", firstName: "Camille", lastName: "D", email: "c@x.com", role: "STUDENT" as const };

function post(body: unknown) {
    return new Request("http://localhost/api/subjects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe("GET /api/subjects", () => {
    it("returns 401 when not logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        const res = await GET();
        expect(res.status).toBe(401);
    });

    it("lists the subjects of the logged-in user", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(listSubjects).mockResolvedValue([] as never);
        const res = await GET();
        expect(res.status).toBe(200);
        expect(listSubjects).toHaveBeenCalledWith("u1");
        expect(await res.json()).toEqual({ subjects: [] });
    });
});

describe("POST /api/subjects", () => {
    it("returns 401 when not logged in", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        const res = await POST(post({}));
        expect(res.status).toBe(401);
    });

    it("returns 400 for a body that is not JSON", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        const res = await POST(post("not json"));
        expect(res.status).toBe(400);
    });

    it("returns 400 with field errors for invalid data", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        const res = await POST(post({ name: "Maths", coefficient: 4, difficulty: 9, examDate: "2026-12-17" }));
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.fields.difficulty).toBeDefined();
        expect(createSubject).not.toHaveBeenCalled();
    });

    it("creates the subject for the logged-in user", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(user);
        vi.mocked(createSubject).mockResolvedValue({ id: "s1" } as never);
        const res = await POST(post({ name: "Maths", coefficient: 4, difficulty: 4, examDate: "2026-12-17" }));
        expect(res.status).toBe(201);
        expect(createSubject).toHaveBeenCalledWith("u1", expect.objectContaining({ name: "Maths" }));
    });
});