import { describe, it, expect } from "vitest";
import { decideAccess } from "@/lib/auth/access";
import type { Session } from "@/lib/auth/session";

const student: Session = { userId: "u1", role: "STUDENT" };
const admin: Session = { userId: "a1", role: "ADMIN" };

const next = { type: "next" };
const redirectTo = (to: string) => ({ type: "redirect", to });

describe("public pages", () => {
    it("lets everybody see the home page", () => {
        expect(decideAccess("/", null)).toEqual(next);
        expect(decideAccess("/", student)).toEqual(next);
    });

    it("lets a page that is not listed through", () => {
        expect(decideAccess("/about", null)).toEqual(next);
    });
});

describe("student pages", () => {
    const pages = ["/dashboard", "/planning", "/verification", "/manual-entry", "/profile"];

    it("sends visitors to the login page", () => {
        for (const page of pages) expect(decideAccess(page, null)).toEqual(redirectTo("/login"));
    });

    it("lets students in", () => {
        for (const page of pages) expect(decideAccess(page, student)).toEqual(next);
    });

    it("lets admins in too", () => {
        for (const page of pages) expect(decideAccess(page, admin)).toEqual(next);
    });

    it("protects the pages under a section", () => {
        expect(decideAccess("/planning/week", null)).toEqual(redirectTo("/login"));
        expect(decideAccess("/profile/edit/password", null)).toEqual(redirectTo("/login"));
    });
});

describe("admin pages", () => {
    it("sends visitors to the login page", () => {
        expect(decideAccess("/admin", null)).toEqual(redirectTo("/login"));
        expect(decideAccess("/admin/users", null)).toEqual(redirectTo("/login"));
    });

    it("sends students back to their dashboard", () => {
        expect(decideAccess("/admin", student)).toEqual(redirectTo("/dashboard"));
        expect(decideAccess("/admin/statistics", student)).toEqual(redirectTo("/dashboard"));
    });

    it("lets admins in", () => {
        expect(decideAccess("/admin", admin)).toEqual(next);
        expect(decideAccess("/admin/users", admin)).toEqual(next);
    });
});

describe("login and signup pages", () => {
    it("are open to visitors", () => {
        expect(decideAccess("/login", null)).toEqual(next);
        expect(decideAccess("/signup", null)).toEqual(next);
    });

    it("send a logged-in student to the dashboard", () => {
        expect(decideAccess("/login", student)).toEqual(redirectTo("/dashboard"));
        expect(decideAccess("/signup", student)).toEqual(redirectTo("/dashboard"));
    });

    it("send a logged-in admin to the admin area", () => {
        expect(decideAccess("/login", admin)).toEqual(redirectTo("/admin/users"));
    });
});

describe("path matching", () => {
    it("does not confuse a page that only starts with the same letters", () => {
        expect(decideAccess("/administrator", null)).toEqual(next);
        expect(decideAccess("/dashboards", null)).toEqual(next);
        expect(decideAccess("/profile-pictures", null)).toEqual(next);
    });
});