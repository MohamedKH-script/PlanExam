import { describe, it, expect } from "vitest";
import { signupSchema, loginSchema } from "@/lib/validators/auth";

const valid = {
    firstName: "Mohamed",
    lastName: "Khaldi",
    email: "mohamed@example.com",
    password: "password123",
};

describe("signupSchema", () => {
    it("accepts valid data", () => {
        expect(signupSchema.safeParse(valid).success).toBe(true);
    });

    it("trims and lowercases the email", () => {
        const result = signupSchema.parse({ ...valid, email: "  Mohamed@Example.COM  " });
        expect(result.email).toBe("mohamed@example.com");
    });

    it("trims the names", () => {
        const result = signupSchema.parse({ ...valid, firstName: "  Mohamed  " });
        expect(result.firstName).toBe("Mohamed");
    });

    it("rejects an invalid email", () => {
        for (const email of ["", "mohamed", "mohamed@", "@example.com", "mohamed example@x.com"]) {
            expect(signupSchema.safeParse({ ...valid, email }).success).toBe(false);
        }
    });

    it("rejects a password shorter than 8 characters", () => {
        expect(signupSchema.safeParse({ ...valid, password: "short12" }).success).toBe(false);
    });

    it("accepts a password of exactly 8 and exactly 72 characters", () => {
        expect(signupSchema.safeParse({ ...valid, password: "a".repeat(8) }).success).toBe(true);
        expect(signupSchema.safeParse({ ...valid, password: "a".repeat(72) }).success).toBe(true);
    });

    it("rejects a password longer than 72 characters (bcrypt limit)", () => {
        expect(signupSchema.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
    });

    it("rejects empty or missing names", () => {
        expect(signupSchema.safeParse({ ...valid, firstName: "   " }).success).toBe(false);
        expect(signupSchema.safeParse({ ...valid, lastName: "" }).success).toBe(false);
        const withoutFirstName = Object.fromEntries(Object.entries(valid).filter(([key]) => key !== "firstName"));
        expect(signupSchema.safeParse(withoutFirstName).success).toBe(false);
    });

    it("reports which field is wrong", () => {
        const result = signupSchema.safeParse({ ...valid, email: "nope", password: "x" });
        expect(result.success).toBe(false);
        if (!result.success) {
            const paths = result.error.issues.map((issue) => issue.path[0]);
            expect(paths).toContain("email");
            expect(paths).toContain("password");
        }
    });

    it("major is optional", () => {
        expect(signupSchema.parse(valid).major).toBeUndefined();
        expect(signupSchema.parse({ ...valid, major: "GLSI" }).major).toBe("GLSI");
    });

    it("never lets the client choose a role", () => {
        const result = signupSchema.parse({ ...valid, role: "ADMIN", suspended: false });
        expect(result).not.toHaveProperty("role");
        expect(result).not.toHaveProperty("suspended");
    });
});

describe("loginSchema", () => {
    it("accepts an email and a password", () => {
        expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    });

    it("normalizes the email like signup does", () => {
        expect(loginSchema.parse({ email: " A@B.CO ", password: "x" }).email).toBe("a@b.co");
    });

    it("rejects an empty password", () => {
        expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    });

    it("does not apply the signup length rules to an existing password", () => {
        expect(loginSchema.safeParse({ email: "a@b.co", password: "abc" }).success).toBe(true);
    });
});
