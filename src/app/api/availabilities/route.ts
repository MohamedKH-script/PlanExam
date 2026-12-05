import { getCurrentUser } from "@/lib/auth/current-user";
import { availabilitySchema } from "@/lib/validators/availability";
import { listAvailabilities, replaceAvailabilities } from "@/lib/services/availability.service";
import { parseBody, serverError, unauthorized } from "@/lib/http";

export async function GET() {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();
        return Response.json({ slots: await listAvailabilities(user.id) });
    } catch (error) {
        return serverError("List availabilities failed", error);
    }
}

// Replaces the whole weekly availability with the slots in the body.
export async function PUT(request: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, availabilitySchema);
        if (!body.ok) return body.response;

        return Response.json({ slots: await replaceAvailabilities(user.id, body.data) });
    } catch (error) {
        return serverError("Replace availabilities failed", error);
    }
}