import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type Role = "STUDENT" | "ADMIN";
export type Session = { userId: string; role: Role };

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // the login lasts 7 days
const ALGORITHM = "HS256";

function getKey(): Uint8Array {
    const secret = process.env.AUTH_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("AUTH_SECRET must be set and be at least 32 characters long");
    }
    return new TextEncoder().encode(secret);
}

function isRole(value: unknown): value is Role {
    return value === "STUDENT" || value === "ADMIN";
}

// Creates the signed token: it says who the user is (sub), their role, and when it expires.
export async function createSessionToken(session: Session): Promise<string> {
    return new SignJWT({ role: session.role })
        .setProtectedHeader({ alg: ALGORITHM })
        .setSubject(session.userId)
        .setIssuedAt()
        .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
        .sign(getKey());
}

// Returns the session if the token is genuine and not expired, otherwise null.
export async function verifySessionToken(token: string | undefined): Promise<Session | null> {
    if (!token) return null;

    const key = getKey();
    try {
        const { payload } = await jwtVerify(token, key, { algorithms: [ALGORITHM] });
        if (!payload.sub || !isRole(payload.role)) return null;
        return { userId: payload.sub, role: payload.role };
    } catch {
        return null;
    }
}

function cookieOptions() {
    return {
        httpOnly: true, // JavaScript in the browser cannot read the cookie (protects against XSS theft)
        secure: process.env.NODE_ENV === "production", // HTTPS only in production
        sameSite: "lax" as const, // not sent on cross-site POSTs (protects against CSRF)
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
    };
}

export async function createSession(session: Session): Promise<void> {
    const token = await createSessionToken(session);
    const store = await cookies();
    store.set(SESSION_COOKIE, token, cookieOptions());
}

export async function readSession(): Promise<Session | null> {
    const store = await cookies();
    return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function deleteSession(): Promise<void> {
    const store = await cookies();
    store.delete(SESSION_COOKIE);
}