import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/services/auth.service", () => ({ loginUser: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ createSession: vi.fn(), deleteSession: vi.fn() }));

import { loginUser } from "@/lib/services/auth.service";
import { createSession, deleteSession } from "@/lib/auth/session";
import { POST as login } from "@/app/api/login/route";
import { POST as logout } from "@/app/api/logout/route";

const validBody = { email: " Mohamed@Example.com ", password: "password123" };

function post(body: unknown): Request {
    return new Request("http://localhost/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("POST /api/login", () => {
    it("answers 200 and starts a session", async () => {
        vi.mocked(loginUser).mockResolvedValue({ ok: true, user: { id: "u1", role: "STUDENT" } });

        const response = await login(post(validBody));

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ user: { id: "u1", role: "STUDENT" } });
        expect(createSession).toHaveBeenCalledWith({ userId: "u1", role: "STUDENT" });
    });

    it("passes the cleaned email to the service", async () => {
        vi.mocked(loginUser).mockResolvedValue({ ok: true, user: { id: "u1", role: "STUDENT" } });

        await login(post(validBody));

        expect(vi.mocked(loginUser).mock.calls[0][0].email).toBe("mohamed@example.com");
    });

    it("answers 400 for a body that is not JSON", async () => {
        const response = await login(post("not json"));
        expect(response.status).toBe(400);
        expect(loginUser).not.toHaveBeenCalled();
    });

    it("answers 400 with the wrong fields for invalid data", async () => {
        const response = await login(post({ email: "nope", password: "" }));

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(Object.keys(body.fields)).toEqual(expect.arrayContaining(["email", "password"]));
        expect(loginUser).not.toHaveBeenCalled();
    });

    it("answers 401 with a message that does not say which part was wrong", async () => {
        vi.mocked(loginUser).mockResolvedValue({ ok: false, error: "INVALID_CREDENTIALS" });

        const response = await login(post(validBody));

        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: "Invalid email or password" });
        expect(createSession).not.toHaveBeenCalled();
    });

    it("answers 403 for a suspended account, without starting a session", async () => {
        vi.mocked(loginUser).mockResolvedValue({ ok: false, error: "ACCOUNT_SUSPENDED" });

        const response = await login(post(validBody));

        expect(response.status).toBe(403);
        expect(createSession).not.toHaveBeenCalled();
    });

    it("answers 500 without leaking details when something crashes", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.mocked(loginUser).mockRejectedValue(new Error("secret database detail"));

        const response = await login(post(validBody));

        expect(response.status).toBe(500);
        expect(JSON.stringify(await response.json())).not.toContain("secret database detail");
        expect(createSession).not.toHaveBeenCalled();
    });

    it("never returns a password or a hash", async () => {
        vi.mocked(loginUser).mockResolvedValue({ ok: true, user: { id: "u1", role: "ADMIN" } });

        const text = JSON.stringify(await (await login(post(validBody))).json());

        expect(text).not.toContain("password");
        expect(text).not.toContain("Hash");
    });
});

describe("POST /api/logout", () => {
    it("deletes the session and answers 200", async () => {
        const response = await logout();

        expect(response.status).toBe(200);
        expect(deleteSession).toHaveBeenCalledTimes(1);
    });
});