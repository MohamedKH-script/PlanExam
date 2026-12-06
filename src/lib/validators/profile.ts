import { z } from "zod";
import { name, newPassword } from "./auth";

// The email, the role and the suspended flag are not here: a student cannot change them.
export const updateProfileSchema = z.object({
    firstName: name("First Name"),
    lastName: name("Last Name"),
    // Left out = unchanged. An empty string clears the major.
    major: z.string()
        .trim()
        .max(100, {error: "Major must be at most 100 characters"})
        .optional(),
});

export const changePasswordSchema = z.object({
    currentPassword: z.string({error: "Current password is required"})
        .min(1, {error: "Current password is required"}),
    newPassword,
}).refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    error: "New password must be different from the current one",
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
