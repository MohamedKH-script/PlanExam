import { prisma } from "@/lib/db/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type { ChangePasswordInput, UpdateProfileInput } from "@/lib/validators/profile";

export type Profile = {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    major: string | null;
};

// The password hash is never in this list, so it can never reach a response by mistake.
const profileSelect = {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    major: true,
} as const;

export type ChangePasswordResult =
    | { ok: true }
    | { ok: false; error: "WRONG_PASSWORD" | "USER_NOT_FOUND" };

export function getProfile(userId: string): Promise<Profile | null> {
    return prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
}

export function updateProfile(userId: string, input: UpdateProfileInput): Promise<Profile> {
    return prisma.user.update({
        where: { id: userId },
        data: {
            firstName: input.firstName,
            lastName: input.lastName,
            // undefined leaves the major as it is, an empty string clears it.
            major: input.major === undefined ? undefined : input.major || null,
        },
        select: profileSelect,
    });
}

export async function changePassword(
    userId: string,
    input: ChangePasswordInput,
): Promise<ChangePasswordResult> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { passwordHash: true },
    });
    if (!user) return { ok: false, error: "USER_NOT_FOUND" };

    // A stolen session alone is not enough to take over the account.
    const currentOk = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!currentOk) return { ok: false, error: "WRONG_PASSWORD" };

    await prisma.user.update({
        where: { id: userId },
        data: { passwordHash: await hashPassword(input.newPassword) },
    });
    return { ok: true };
}
