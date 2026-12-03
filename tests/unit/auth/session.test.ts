import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SignJWT } from "jose";

const store = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn(), delete: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn(async () => store) }));

import {
    createSession,
    createSessionToken,
    deleteSession,
    readSession,
    SESSION_COOKIE,
    SESSION_MAX_AGE_SECONDS,
    verifySessionToken,
} from "@/lib/auth/session";

const SECRET = "a-test-secret-that-is-at-least-32-characters-long";
const OTHER_SECRET = "another-secret-that-is-also-32-characters-long!";

function base64url(value: object): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
}

beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", SECRET);
    vi.clearAllMocks();
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

describe("session token", () => {
    it("gives back the user id and the role", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });
        expect(await verifySessionToken(token)).toEqual({ userId: "u1", role: "STUDENT" });
    });

    it("keeps the ADMIN role", async () => {
        const token = await createSessionToken({ userId: "a1", role: "ADMIN" });
        expect(await verifySessionToken(token)).toEqual({ userId: "a1", role: "ADMIN" });
    });

    it("refuses a missing token", async () => {
        expect(await verifySessionToken(undefined)).toBeNull();
        expect(await verifySessionToken("")).toBeNull();
    });

    it("refuses garbage", async () => {
        expect(await verifySessionToken("not-a-token")).toBeNull();
        expect(await verifySessionToken("a.b.c")).toBeNull();
    });

    it("refuses a token whose content was edited (role changed to ADMIN)", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });
        const [header, , signature] = token.split(".");
        const forgedPayload = base64url({ sub: "u1", role: "ADMIN", exp: 9999999999 });

        expect(await verifySessionToken(`${header}.${forgedPayload}.${signature}`)).toBeNull();
    });

    it("refuses a token signed with another secret", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });
        vi.stubEnv("AUTH_SECRET", OTHER_SECRET);

        expect(await verifySessionToken(token)).toBeNull();
    });

    it("refuses an unsigned token (algorithm none)", async () => {
        const token = `${base64url({ alg: "none", typ: "JWT" })}.${base64url({ sub: "u1", role: "ADMIN" })}.`;
        expect(await verifySessionToken(token)).toBeNull();
    });

    it("refuses a token with an unknown role", async () => {
        const token = await new SignJWT({ role: "SUPERUSER" })
            .setProtectedHeader({ alg: "HS256" })
            .setSubject("u1")
            .setExpirationTime("1h")
            .sign(new TextEncoder().encode(SECRET));

        expect(await verifySessionToken(token)).toBeNull();
    });

    it("refuses a token without a user id", async () => {
        const token = await new SignJWT({ role: "STUDENT" })
            .setProtectedHeader({ alg: "HS256" })
            .setExpirationTime("1h")
            .sign(new TextEncoder().encode(SECRET));

        expect(await verifySessionToken(token)).toBeNull();
    });

    it("is valid before 7 days and expired after", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });

        vi.setSystemTime(new Date("2026-12-07T10:00:00Z")); // 6 days later
        expect(await verifySessionToken(token)).not.toBeNull();

        vi.setSystemTime(new Date("2026-12-09T10:00:00Z")); // 8 days later
        expect(await verifySessionToken(token)).toBeNull();
    });

    it("fails loudly when the secret is missing or too short", async () => {
        vi.stubEnv("AUTH_SECRET", "");
        await expect(createSessionToken({ userId: "u1", role: "STUDENT" })).rejects.toThrow("AUTH_SECRET");
        await expect(verifySessionToken("some.token.here")).rejects.toThrow("AUTH_SECRET");

        vi.stubEnv("AUTH_SECRET", "too-short");
        await expect(createSessionToken({ userId: "u1", role: "STUDENT" })).rejects.toThrow("AUTH_SECRET");
    });
});

describe("session cookie", () => {
    it("is set with the safe options", async () => {
        await createSession({ userId: "u1", role: "STUDENT" });

        expect(store.set).toHaveBeenCalledTimes(1);
        const [name, value, options] = store.set.mock.calls[0];
        expect(name).toBe(SESSION_COOKIE);
        expect(typeof value).toBe("string");
        expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_SECONDS });
    });

    it("contains a token that can be verified", async () => {
        await createSession({ userId: "u7", role: "ADMIN" });

        const token = store.set.mock.calls[0][1];
        expect(await verifySessionToken(token)).toEqual({ userId: "u7", role: "ADMIN" });
    });

    it("is HTTPS-only in production, but not in development", async () => {
        vi.stubEnv("NODE_ENV", "production");
        await createSession({ userId: "u1", role: "STUDENT" });
        expect(store.set.mock.calls[0][2].secure).toBe(true);

        vi.stubEnv("NODE_ENV", "development");
        await createSession({ userId: "u1", role: "STUDENT" });
        expect(store.set.mock.calls[1][2].secure).toBe(false);
    });

    it("lasts 7 days", () => {
        expect(SESSION_MAX_AGE_SECONDS).toBe(604800);
    });

    it("is read back as a session", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });
        store.get.mockReturnValue({ value: token });

        expect(await readSession()).toEqual({ userId: "u1", role: "STUDENT" });
        expect(store.get).toHaveBeenCalledWith(SESSION_COOKIE);
    });

    it("gives no session when there is no cookie", async () => {
        store.get.mockReturnValue(undefined);
        expect(await readSession()).toBeNull();
    });

    it("gives no session when the cookie holds a forged token", async () => {
        store.get.mockReturnValue({ value: "forged.token.value" });
        expect(await readSession()).toBeNull();
    });

    it("is deleted on logout", async () => {
        await deleteSession();
        expect(store.delete).toHaveBeenCalledWith(SESSION_COOKIE);
    });
});