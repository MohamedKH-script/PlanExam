import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));

import { prisma } from "@/lib/db/prisma";
import { registerUser } from "@/lib/services/auth.service";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

const db = prisma as unknown as { user: { findUnique: Mock; create: Mock } };

const input = {
    firstName: "Mohamed",
    lastName: "Khaldi",
    email: "mohamed@example.com",
    password: "password123",
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe("password helpers", () => {
    it("hashes a password and verifies it", async () => {
        const hash = await hashPassword("password123");
        expect(hash).not.toBe("password123");
        expect(await verifyPassword("password123", hash)).toBe(true);
        expect(await verifyPassword("wrong-password", hash)).toBe(false);
    });
});

describe("registerUser", () => {
    it("refuses an email that is already registered", async () => {
        db.user.findUnique.mockResolvedValue({ id: "u1" });

        const result = await registerUser(input);

        expect(result).toEqual({ ok: false, error: "EMAIL_TAKEN" });
        expect(db.user.create).not.toHaveBeenCalled();
    });

    it("creates the user with a hashed password, never the plain one", async () => {
        db.user.findUnique.mockResolvedValue(null);
        db.user.create.mockResolvedValue({ id: "u2", email: input.email });

        const result = await registerUser(input);

        expect(result).toEqual({ ok: true, user: { id: "u2", email: input.email } });
        const data = db.user.create.mock.calls[0][0].data;
        expect(data.passwordHash).not.toBe(input.password);
        expect(await verifyPassword(input.password, data.passwordHash)).toBe(true);
        expect(data).not.toHaveProperty("password");
    });

    it("does not set a role (new accounts are students)", async () => {
        db.user.findUnique.mockResolvedValue(null);
        db.user.create.mockResolvedValue({ id: "u2", email: input.email });

        await registerUser(input);

        const data = db.user.create.mock.calls[0][0].data;
        expect(data).not.toHaveProperty("role");
    });

    it("stores an empty major as null", async () => {
        db.user.findUnique.mockResolvedValue(null);
        db.user.create.mockResolvedValue({ id: "u2", email: input.email });

        await registerUser({ ...input, major: "" });

        expect(db.user.create.mock.calls[0][0].data.major).toBeNull();
    });

    it("only selects the id and the email, never the password hash", async () => {
        db.user.findUnique.mockResolvedValue(null);
        db.user.create.mockResolvedValue({ id: "u2", email: input.email });

        await registerUser(input);

        expect(db.user.create.mock.calls[0][0].select).toEqual({ id: true, email: true });
    });

    it("treats a unique-constraint error (two signups at once) as EMAIL_TAKEN", async () => {
        db.user.findUnique.mockResolvedValue(null);
        db.user.create.mockRejectedValue(Object.assign(new Error("Unique constraint"), { code: "P2002" }));

        expect(await registerUser(input)).toEqual({ ok: false, error: "EMAIL_TAKEN" });
    });

    it("lets other database errors through", async () => {
        db.user.findUnique.mockResolvedValue(null);
        db.user.create.mockRejectedValue(new Error("connection lost"));

        await expect(registerUser(input)).rejects.toThrow("connection lost");
    });
});
