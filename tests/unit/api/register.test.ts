import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/services/auth.service", () => ({ registerUser: vi.fn() }));

import { registerUser } from "@/lib/services/auth.service";
import { POST } from "@/app/api/register/route";

const validBody = {
    firstName: "Mohamed",
    lastName: "Khaldi",
    email: "Mohamed@Example.com",
    password: "password123",
};

function post(body: unknown): Request {
    return new Request("http://localhost/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("POST /api/register", () => {
    it("answers 201 with the new user", async () => {
        vi.mocked(registerUser).mockResolvedValue({ ok: true, user: { id: "u1", email: "mohamed@example.com" } });

        const response = await POST(post(validBody));

        expect(response.status).toBe(201);
        expect(await response.json()).toEqual({ user: { id: "u1", email: "mohamed@example.com" } });
    });

    it("passes the cleaned data to the service (email in lowercase)", async () => {
        vi.mocked(registerUser).mockResolvedValue({ ok: true, user: { id: "u1", email: "mohamed@example.com" } });

        await POST(post(validBody));

        expect(vi.mocked(registerUser).mock.calls[0][0].email).toBe("mohamed@example.com");
    });

    it("answers 400 for a body that is not JSON", async () => {
        const response = await POST(post("this is not json"));
        expect(response.status).toBe(400);
        expect(registerUser).not.toHaveBeenCalled();
    });

    it("answers 400 with the wrong fields for invalid data", async () => {
        const response = await POST(post({ ...validBody, email: "nope", password: "x" }));

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(Object.keys(body.fields)).toEqual(expect.arrayContaining(["email", "password"]));
        expect(registerUser).not.toHaveBeenCalled();
    });

    it("answers 409 when the email is already registered", async () => {
        vi.mocked(registerUser).mockResolvedValue({ ok: false, error: "EMAIL_TAKEN" });

        const response = await POST(post(validBody));

        expect(response.status).toBe(409);
    });

    it("ignores a role sent by the client", async () => {
        vi.mocked(registerUser).mockResolvedValue({ ok: true, user: { id: "u1", email: "mohamed@example.com" } });

        await POST(post({ ...validBody, role: "ADMIN" }));

        expect(vi.mocked(registerUser).mock.calls[0][0]).not.toHaveProperty("role");
    });

    it("answers 500 without leaking details when the service crashes", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.mocked(registerUser).mockRejectedValue(new Error("secret database detail"));

        const response = await POST(post(validBody));

        expect(response.status).toBe(500);
        expect(JSON.stringify(await response.json())).not.toContain("secret database detail");
    });

    it("never returns a password or a hash", async () => {
        vi.mocked(registerUser).mockResolvedValue({ ok: true, user: { id: "u1", email: "mohamed@example.com" } });

        const text = JSON.stringify(await (await POST(post(validBody))).json());

        expect(text).not.toContain("password");
        expect(text).not.toContain("Hash");
    });
});
