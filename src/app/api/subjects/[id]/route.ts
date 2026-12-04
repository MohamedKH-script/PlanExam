import { getCurrentUser } from "@/lib/auth/current-user";
import { updateSubjectSchema } from "@/lib/validators/subjects";
import { deleteSubject, updateSubject } from "@/lib/services/subjects.service";
import { notFound, parseBody, serverError, unauthorized } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, updateSubjectSchema);
        if (!body.ok) return body.response;

        const { id } = await params;
        const subject = await updateSubject(user.id, id, body.data);
        if (!subject) return notFound("Subject");
        return Response.json({ subject });
    } catch (error) {
        return serverError("Update subject failed", error);
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const { id } = await params;
        const deleted = await deleteSubject(user.id, id);
        if (!deleted) return notFound("Subject");
        return new Response(null, { status: 204 });
    } catch (error) {
        return serverError("Delete subject failed", error);
    }
}