import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy, config } from "@/proxy";
import { createSessionToken } from "@/lib/auth/session";

const SECRET = "a-test-secret-that-is-at-least-32-characters-long";

function request(path: string, token?: string): NextRequest {
    return new NextRequest(`http://localhost:3000${path}`, {
        headers: token ? { cookie: `session=${token}` } : {},
    });
}

function location(response: Response): string | null {
    return response.headers.get("location");
}

beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", SECRET);
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("proxy", () => {
    it("sends a visitor from a protected page to /login", async () => {
        const response = await proxy(request("/dashboard"));

        expect(response.status).toBe(307);
        expect(location(response)).toBe("http://localhost:3000/login");
    });

    it("lets a logged-in student through", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });

        const response = await proxy(request("/planning", token));

        expect(location(response)).toBeNull();
        expect(response.headers.get("x-middleware-next")).toBe("1");
    });

    it("sends a student away from the admin area", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });

        const response = await proxy(request("/admin/users", token));

        expect(location(response)).toBe("http://localhost:3000/dashboard");
    });

    it("lets an admin into the admin area", async () => {
        const token = await createSessionToken({ userId: "a1", role: "ADMIN" });

        const response = await proxy(request("/admin/users", token));

        expect(location(response)).toBeNull();
    });

    it("treats a forged cookie like no cookie", async () => {
        const response = await proxy(request("/dashboard", "forged.token.value"));

        expect(location(response)).toBe("http://localhost:3000/login");
    });

    it("treats an expired cookie like no cookie", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });
        vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));

        const response = await proxy(request("/dashboard", token));
        vi.useRealTimers();

        expect(location(response)).toBe("http://localhost:3000/login");
    });

    it("lets a visitor see the public pages", async () => {
        const response = await proxy(request("/"));
        expect(location(response)).toBeNull();
    });

    it("sends a logged-in user away from /login", async () => {
        const token = await createSessionToken({ userId: "u1", role: "STUDENT" });

        const response = await proxy(request("/login", token));

        expect(location(response)).toBe("http://localhost:3000/dashboard");
    });
});

describe("proxy matcher", () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`);

    it("skips the API routes, Next.js files and images", () => {
        for (const path of ["/api/login", "/_next/static/chunk.js", "/_next/image", "/logo.png", "/favicon.ico"]) {
            expect(pattern.test(path)).toBe(false);
        }
    });

    it("runs on the pages", () => {
        for (const path of ["/", "/dashboard", "/admin/users", "/login"]) {
            expect(pattern.test(path)).toBe(true);
        }
    });
});