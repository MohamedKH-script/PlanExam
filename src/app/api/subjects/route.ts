import { getCurrentUser } from "@/lib/auth/current-user";
import { createSubjectSchema } from "@/lib/validators/subjects";
import { createSubject, listSubjects } from "@/lib/services/subjects.service";
import { parseBody, serverError, unauthorized } from "@/lib/http";

export async function GET() {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();
        return Response.json({ subjects: await listSubjects(user.id) });
    } catch (error) {
        return serverError("List subjects failed", error);
    }
}

export async function POST(request: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, createSubjectSchema);
        if (!body.ok) return body.response;

        const subject = await createSubject(user.id, body.data);
        return Response.json({ subject }, { status: 201 });
    } catch (error) {
        return serverError("Create subject failed", error);
    }
}