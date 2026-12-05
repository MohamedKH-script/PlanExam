import { getCurrentUser } from "@/lib/auth/current-user";
import { toSessionDTO } from "@/lib/plan";
import { listSessions, rebuildPlan } from "@/lib/services/plans.service";
import { serverError, unauthorized } from "@/lib/http";

const REASONS = {
    NO_SUBJECTS: "Add at least one subject before generating your plan.",
    NO_AVAILABILITY: "Add at least one availability slot before generating your plan.",
} as const;

// Generates the plan, or rebuilds the future part of it. Safe to call again at any time.
export async function POST() {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const result = await rebuildPlan(user.id);
        if (!result.ok) {
            return Response.json({ error: REASONS[result.reason], reason: result.reason }, { status: 422 });
        }

        const sessions = (await listSessions(user.id)).map(toSessionDTO);
        return Response.json({
            summary: { created: result.created, kept: result.kept, removed: result.removed },
            sessions,
        });
    } catch (error) {
        return serverError("Generate plan failed", error);
    }
}
