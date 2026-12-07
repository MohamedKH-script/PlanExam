import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { readSession } from "./session";
import type { Role } from "./session";
import { cache } from "react";

export type CurrentUser = {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: Role;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
    const session = await readSession();
    if (!session) return null;
    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, firstName: true, lastName: true, email: true, role: true, suspended: true },
    });
    if (!user || user.suspended) return null;

    return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
    };
});

export async function requireUser():Promise<CurrentUser> {
    const user = await getCurrentUser();
    if(!user) redirect("/api/session-ended"); // clears a dead cookie, then goes to /login
    return user;
}
export async function requireAdmin(): Promise<CurrentUser> {
    const user = await requireUser();
    if (user.role !== "ADMIN") redirect("/dashboard");
    return user;
}