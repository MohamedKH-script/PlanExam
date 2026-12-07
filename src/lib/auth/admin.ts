import { getCurrentUser, type CurrentUser } from "@/lib/auth/current-user";
import { forbidden, unauthorized } from "@/lib/http";

type AdminCheck = { ok: true; user: CurrentUser } | { ok: false; response: Response };

// For API routes: 401 when logged out, 403 for anyone who is not an admin.
export async function requireAdminApi(): Promise<AdminCheck> {
    const user = await getCurrentUser();
    if (!user) return { ok: false, response: unauthorized() };
    if (user.role !== "ADMIN") return { ok: false, response: forbidden() };
    return { ok: true, user };
}