import { getCurrentUser } from "@/lib/auth/current-user";
import { toSessionDTO } from "@/lib/plan";
import { listSessions } from "@/lib/services/plans.service";
import { serverError, unauthorized } from "@/lib/http";

// The sessions the calendar displays.
export async function GET() {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const sessions = (await listSessions(user.id)).map(toSessionDTO);
        return Response.json({ sessions });
    } catch (error) {
        return serverError("List sessions failed", error);
    }
}
