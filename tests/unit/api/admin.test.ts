import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/services/admin.service", () => ({
    listUsers: vi.fn(),
    setSuspended: vi.fn(),
    deleteUser: vi.fn(),
    getStatistics: vi.fn(),
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { deleteUser, getStatistics, listUsers, setSuspended } from "@/lib/services/admin.service";
import { GET as listRoute } from "@/app/api/admin/users/route";
import { DELETE, PATCH } from "@/app/api/admin/users/[id]/route";
import { GET as statisticsRoute } from "@/app/api/admin/statistics/route";

const admin = { id: "a1", firstName: "Ada", lastName: "Min", email: "a@x.com", role: "ADMIN" as const };
const student = { id: "u1", firstName: "Camille", lastName: "D", email: "c@x.com", role: "STUDENT" as const };
const ctx = { params: Promise.resolve({ id: "u2" }) };

const get = (url = "http://localhost/api/admin/users") => new Request(url);
const patch = (body: unknown) =>
    new Request("http://localhost/api/admin/users/u2", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
const del = () => new Request("http://localhost/api/admin/users/u2", { method: "DELETE" });

beforeEach(() => {
    vi.resetAllMocks();
});

describe("who can use the admin routes", () => {
    it("returns 401 when logged out and 403 for a student, on every route", async () => {
        const calls = [
            () => listRoute(get()),
            () => PATCH(patch({ suspended: true }), ctx),
            () => DELETE(del(), ctx),
            () => statisticsRoute(),
        ];

        vi.mocked(getCurrentUser).mockResolvedValue(null);
        for (const call of calls) expect((await call()).status).toBe(401);

        vi.mocked(getCurrentUser).mockResolvedValue(student);
        for (const call of calls) expect((await call()).status).toBe(403);

        expect(listUsers).not.toHaveBeenCalled();
        expect(setSuspended).not.toHaveBeenCalled();
        expect(deleteUser).not.toHaveBeenCalled();
        expect(getStatistics).not.toHaveBeenCalled();
    });
});

describe("GET /api/admin/users", () => {
    it("passes the cleaned query to the service", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);
        vi.mocked(listUsers).mockResolvedValue({ users: [], page: 2, pageSize: 20, total: 0, totalPages: 1 });

        const res = await listRoute(get("http://localhost/api/admin/users?q=cam&status=suspended&page=2"));

        expect(res.status).toBe(200);
        expect(listUsers).toHaveBeenCalledWith({ q: "cam", status: "suspended", page: 2 });
    });
});

describe("PATCH /api/admin/users/[id]", () => {
    it("returns 400 for a body without a boolean", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);
        expect((await PATCH(patch({ suspended: "yes" }), ctx)).status).toBe(400);
        expect(setSuspended).not.toHaveBeenCalled();
    });

    it("maps each refusal to its status", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);

        vi.mocked(setSuspended).mockResolvedValueOnce({ ok: false, reason: "SELF" });
        const self = await PATCH(patch({ suspended: true }), ctx);
        expect(self.status).toBe(400);
        expect((await self.json()).code).toBe("SELF");

        vi.mocked(setSuspended).mockResolvedValueOnce({ ok: false, reason: "ADMIN_TARGET" });
        expect((await PATCH(patch({ suspended: true }), ctx)).status).toBe(403);

        vi.mocked(setSuspended).mockResolvedValueOnce({ ok: false, reason: "NOT_FOUND" });
        expect((await PATCH(patch({ suspended: true }), ctx)).status).toBe(404);
    });

    it("suspends the user for the logged-in admin", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);
        vi.mocked(setSuspended).mockResolvedValue({ ok: true });

        const res = await PATCH(patch({ suspended: true }), ctx);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ user: { id: "u2", suspended: true } });
        expect(setSuspended).toHaveBeenCalledWith("a1", "u2", true);
    });
});

describe("DELETE /api/admin/users/[id]", () => {
    it("maps refusals and deletes with 204", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);

        vi.mocked(deleteUser).mockResolvedValueOnce({ ok: false, reason: "SELF" });
        expect((await DELETE(del(), ctx)).status).toBe(400);

        vi.mocked(deleteUser).mockResolvedValueOnce({ ok: false, reason: "NOT_FOUND" });
        expect((await DELETE(del(), ctx)).status).toBe(404);

        vi.mocked(deleteUser).mockResolvedValueOnce({ ok: true });
        const res = await DELETE(del(), ctx);
        expect(res.status).toBe(204);
        expect(deleteUser).toHaveBeenLastCalledWith("a1", "u2");
    });
});

describe("GET /api/admin/statistics", () => {
    it("returns the statistics to an admin", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);
        const statistics = { users: { total: 1 } };
        vi.mocked(getStatistics).mockResolvedValue(statistics as never);

        const res = await statisticsRoute();

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ statistics });
    });
});