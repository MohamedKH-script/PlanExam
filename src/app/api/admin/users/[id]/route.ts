import { requireAdminApi } from "@/lib/auth/admin";
import { setSuspendedSchema } from "@/lib/validators/admin";
import { deleteUser, setSuspended, type UserActionResult } from "@/lib/services/admin.service";
import { notFound, parseBody, serverError } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

function refusal(reason: Extract<UserActionResult, { ok: false }>["reason"]) {
    if (reason === "NOT_FOUND") return notFound("User");
    if (reason === "SELF") {
        return Response.json({ error: "You can't change your own account here", code: "SELF" }, { status: 400 });
    }
    return Response.json({ error: "Admin accounts can't be changed here", code: "ADMIN_TARGET" }, { status: 403 });
}

export async function PATCH(request: Request, { params }: Context) {
    try {
        const admin = await requireAdminApi();
        if (!admin.ok) return admin.response;

        const body = await parseBody(request, setSuspendedSchema);
        if (!body.ok) return body.response;

        const { id } = await params;
        const result = await setSuspended(admin.user.id, id, body.data.suspended);
        if (!result.ok) return refusal(result.reason);

        return Response.json({ user: { id, suspended: body.data.suspended } });
    } catch (error) {
        return serverError("Update user failed", error);
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    try {
        const admin = await requireAdminApi();
        if (!admin.ok) return admin.response;

        const { id } = await params;
        const result = await deleteUser(admin.user.id, id);
        if (!result.ok) return refusal(result.reason);

        return new Response(null, { status: 204 });
    } catch (error) {
        return serverError("Delete user failed", error);
    }
}