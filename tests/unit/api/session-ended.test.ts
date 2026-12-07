import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session", () => ({ readSession: vi.fn(), deleteSession: vi.fn() }));
vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { deleteSession, readSession } from "@/lib/auth/session";
import { GET } from "@/app/api/session-ended/route";

const request = () => new Request("http://localhost:3000/api/session-ended");
const where = (res: Response) => {
    const url = new URL(res.headers.get("location") ?? "");
    return url.pathname + url.search;
};

const session = { userId: "u1", role: "STUDENT" as const };
const student = { id: "u1", firstName: "C", lastName: "D", email: "c@x.com", role: "STUDENT" as const };
const admin = { ...student, id: "a1", role: "ADMIN" as const };

beforeEach(() => {
    vi.resetAllMocks();
});

describe("GET /api/session-ended", () => {
    it("sends a visitor without a cookie to the login page", async () => {
        vi.mocked(readSession).mockResolvedValue(null);

        const res = await GET(request());

        expect(where(res)).toBe("/login");
        expect(deleteSession).not.toHaveBeenCalled();
    });

    it("does not end a working login: it sends the user to their home page", async () => {
        vi.mocked(readSession).mockResolvedValue(session);
        vi.mocked(getCurrentUser).mockResolvedValue(student);
        expect(where(await GET(request()))).toBe("/dashboard");

        vi.mocked(getCurrentUser).mockResolvedValue(admin);
        expect(where(await GET(request()))).toBe("/admin/users");

        expect(deleteSession).not.toHaveBeenCalled();
    });

    it("clears the cookie when the account is suspended or deleted", async () => {
        vi.mocked(readSession).mockResolvedValue(session);
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        const res = await GET(request());

        expect(deleteSession).toHaveBeenCalledTimes(1);
        expect(where(res)).toBe("/login?ended=1");
    });
});