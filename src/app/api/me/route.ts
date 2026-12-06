import { getCurrentUser } from "@/lib/auth/current-user";
import { updateProfileSchema } from "@/lib/validators/profile";
import { updateProfile } from "@/lib/services/profile.service";
import { parseBody, serverError, unauthorized } from "@/lib/http";

// Tells the browser who is logged in.
export async function GET() {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Not authenticated" }, { status: 401 });
    return Response.json({ user });
}

// Changes the name and the major of the logged-in user.
export async function PATCH(request: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, updateProfileSchema);
        if (!body.ok) return body.response;

        const profile = await updateProfile(user.id, body.data);
        return Response.json({ user: profile });
    } catch (error) {
        return serverError("Update profile failed", error);
    }
}
