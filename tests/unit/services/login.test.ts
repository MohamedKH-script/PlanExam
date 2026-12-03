import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));
vi.mock("@/lib/auth/password", () => ({
    hashPassword: vi.fn(async () => "dummy-hash"),
    verifyPassword: vi.fn(),
}));

import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { loginUser } from "@/lib/services/auth.service";

const db = prisma as unknown as { user: { findUnique: Mock } };
const verify = verifyPassword as unknown as Mock;

const input = { email: "mohamed@example.com", password: "password123" };
const storedUser = { id: "u1", passwordHash: "stored-hash", role: "STUDENT", suspended: false };

beforeEach(() => {
    vi.clearAllMocks();
});

describe("loginUser", () => {
    it("logs in with the right password", async () => {
        db.user.findUnique.mockResolvedValue(storedUser);
        verify.mockResolvedValue(true);

        expect(await loginUser(input)).toEqual({ ok: true, user: { id: "u1", role: "STUDENT" } });
        expect(verify).toHaveBeenCalledWith("password123", "stored-hash");
    });

    it("passes the ADMIN role through", async () => {
        db.user.findUnique.mockResolvedValue({ ...storedUser, id: "a1", role: "ADMIN" });
        verify.mockResolvedValue(true);

        expect(await loginUser(input)).toEqual({ ok: true, user: { id: "a1", role: "ADMIN" } });
    });

    it("refuses a wrong password", async () => {
        db.user.findUnique.mockResolvedValue(storedUser);
        verify.mockResolvedValue(false);

        expect(await loginUser(input)).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
    });

    it("refuses an unknown email with the same error as a wrong password", async () => {
        db.user.findUnique.mockResolvedValue(null);
        verify.mockResolvedValue(false);

        expect(await loginUser(input)).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
    });

    it("still compares a password when the email is unknown (same response time)", async () => {
        db.user.findUnique.mockResolvedValue(null);
        verify.mockResolvedValue(false);

        await loginUser(input);

        expect(verify).toHaveBeenCalledTimes(1);
        expect(verify).toHaveBeenCalledWith("password123", "dummy-hash");
    });

    it("never logs in an unknown email, even if the comparison said yes", async () => {
        db.user.findUnique.mockResolvedValue(null);
        verify.mockResolvedValue(true);

        expect(await loginUser(input)).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
    });

    it("refuses a suspended account that has the right password", async () => {
        db.user.findUnique.mockResolvedValue({ ...storedUser, suspended: true });
        verify.mockResolvedValue(true);

        expect(await loginUser(input)).toEqual({ ok: false, error: "ACCOUNT_SUSPENDED" });
    });

    it("does not reveal the suspension to someone with the wrong password", async () => {
        db.user.findUnique.mockResolvedValue({ ...storedUser, suspended: true });
        verify.mockResolvedValue(false);

        expect(await loginUser(input)).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
    });

    it("asks the database for exactly the fields it needs", async () => {
        db.user.findUnique.mockResolvedValue(storedUser);
        verify.mockResolvedValue(true);

        await loginUser(input);

        expect(db.user.findUnique).toHaveBeenCalledWith({
            where: { email: "mohamed@example.com" },
            select: { id: true, passwordHash: true, role: true, suspended: true },
        });
    });

    it("never returns the password hash", async () => {
        db.user.findUnique.mockResolvedValue(storedUser);
        verify.mockResolvedValue(true);

        expect(JSON.stringify(await loginUser(input))).not.toContain("stored-hash");
    });
});