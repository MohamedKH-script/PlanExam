import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

vi.mock("@/lib/db/prisma", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/lib/auth/session", () => ({ readSession: vi.fn() }));
vi.mock("next/navigation", () => ({
    redirect: vi.fn((to: string) => {
        throw new Error(`REDIRECT:${to}`); // like Next.js, redirect() never returns
    }),
}));

import { prisma } from "@/lib/db/prisma";
import { readSession } from "@/lib/auth/session";
import { getCurrentUser, requireAdmin, requireUser } from "@/lib/auth/current-user";

const db = prisma as unknown as { user: { findUnique: Mock } };
const session = readSession as unknown as Mock;

const row = {
    id: "u1",
    firstName: "Mohamed",
    lastName: "Khaldi",
    email: "mohamed@example.com",
    role: "STUDENT",
    suspended: false,
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe("getCurrentUser", () => {
    it("gives null without a session, and does not touch the database", async () => {
        session.mockResolvedValue(null);

        expect(await getCurrentUser()).toBeNull();
        expect(db.user.findUnique).not.toHaveBeenCalled();
    });

    it("gives the user of a valid session", async () => {
        session.mockResolvedValue({ userId: "u1", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue(row);

        expect(await getCurrentUser()).toEqual({
            id: "u1",
            firstName: "Mohamed",
            lastName: "Khaldi",
            email: "mohamed@example.com",
            role: "STUDENT",
        });
    });

    it("looks the user up by the id in the token", async () => {
        session.mockResolvedValue({ userId: "u42", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue({ ...row, id: "u42" });

        await getCurrentUser();

        expect(db.user.findUnique.mock.calls[0][0].where).toEqual({ id: "u42" });
    });

    it("gives null when the account was deleted", async () => {
        session.mockResolvedValue({ userId: "u1", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue(null);

        expect(await getCurrentUser()).toBeNull();
    });

    it("gives null when the account was suspended after the login", async () => {
        session.mockResolvedValue({ userId: "u1", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue({ ...row, suspended: true });

        expect(await getCurrentUser()).toBeNull();
    });

    it("trusts the role in the database, not the one in the token", async () => {
        session.mockResolvedValue({ userId: "u1", role: "ADMIN" }); // old token
        db.user.findUnique.mockResolvedValue({ ...row, role: "STUDENT" }); // demoted since

        expect((await getCurrentUser())?.role).toBe("STUDENT");
    });

    it("never returns the password hash or the suspension flag", async () => {
        session.mockResolvedValue({ userId: "u1", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue({ ...row, passwordHash: "secret-hash" });

        const user = await getCurrentUser();

        expect(user).not.toHaveProperty("passwordHash");
        expect(user).not.toHaveProperty("suspended");
        expect(db.user.findUnique.mock.calls[0][0].select).not.toHaveProperty("passwordHash");
    });
});

describe("requireUser", () => {
    it("returns the user", async () => {
        session.mockResolvedValue({ userId: "u1", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue(row);

        expect((await requireUser()).id).toBe("u1");
    });

    it("sends a visitor to /login", async () => {
        session.mockResolvedValue(null);

        await expect(requireUser()).rejects.toThrow("REDIRECT:/api/session-ended");
    });
});

describe("requireAdmin", () => {
    it("returns an admin", async () => {
        session.mockResolvedValue({ userId: "a1", role: "ADMIN" });
        db.user.findUnique.mockResolvedValue({ ...row, id: "a1", role: "ADMIN" });

        expect((await requireAdmin()).role).toBe("ADMIN");
    });

    it("sends a visitor to /login", async () => {
        session.mockResolvedValue(null);

        await expect(requireAdmin()).rejects.toThrow("REDIRECT:/api/session-ended");
    });

    it("sends a student to the dashboard", async () => {
        session.mockResolvedValue({ userId: "u1", role: "STUDENT" });
        db.user.findUnique.mockResolvedValue(row);

        await expect(requireAdmin()).rejects.toThrow("REDIRECT:/dashboard");
    });

    it("refuses a token that says ADMIN when the database says STUDENT", async () => {
        session.mockResolvedValue({ userId: "u1", role: "ADMIN" });
        db.user.findUnique.mockResolvedValue({ ...row, role: "STUDENT" });

        await expect(requireAdmin()).rejects.toThrow("REDIRECT:/dashboard");
    });
});