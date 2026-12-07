import { requireAdminApi } from "@/lib/auth/admin";
import { listUsersQuerySchema } from "@/lib/validators/admin";
import { listUsers } from "@/lib/services/admin.service";
import { serverError } from "@/lib/http";

export async function GET(request: Request) {
    try {
        const admin = await requireAdminApi();
        if (!admin.ok) return admin.response;

        const query = listUsersQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
        return Response.json(await listUsers(query));
    } catch (error) {
        return serverError("List users failed", error);
    }
}