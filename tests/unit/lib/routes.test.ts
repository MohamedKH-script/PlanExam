import { describe, it, expect } from "vitest";
import { homePathFor } from "@/lib/routes";

describe("homePathFor", () => {
    it("sends students to the dashboard", () => {
        expect(homePathFor("STUDENT")).toBe("/dashboard");
    });

    it("sends admins to the admin area", () => {
        expect(homePathFor("ADMIN")).toBe("/admin/users");
    });
});