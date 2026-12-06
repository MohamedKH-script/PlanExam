import { getCurrentUser } from "@/lib/auth/current-user";
import { toSessionDTO } from "@/lib/plan";
import { updateSessionSchema } from "@/lib/validators/sessions";
import { updateSessionStatus } from "@/lib/services/sessions.service";
import { notFound, parseBody, serverError, unauthorized } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, updateSessionSchema);
        if (!body.ok) return body.response;

        const { id } = await params;
        const row = await updateSessionStatus(user.id, id, body.data);
        if (!row) return notFound("Session");

        return Response.json({ session: toSessionDTO(row) });
    } catch (error) {
        return serverError("Update session failed", error);
    }
}