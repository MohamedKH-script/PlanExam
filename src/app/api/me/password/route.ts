import { getCurrentUser } from "@/lib/auth/current-user";
import { changePasswordSchema } from "@/lib/validators/profile";
import { changePassword } from "@/lib/services/profile.service";
import { notFound, parseBody, serverError, unauthorized } from "@/lib/http";

export async function PUT(request: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, changePasswordSchema);
        if (!body.ok) return body.response;

        const result = await changePassword(user.id, body.data);
        if (!result.ok) {
            if (result.error === "WRONG_PASSWORD") {
                // 400 and not 401: the user is logged in, only this field is wrong.
                return Response.json(
                    { error: "Invalid data", fields: { currentPassword: ["Current password is incorrect"] } },
                    { status: 400 },
                );
            }
            return notFound("User");
        }
        return new Response(null, { status: 204 });
    } catch (error) {
        return serverError("Change password failed", error);
    }
}
