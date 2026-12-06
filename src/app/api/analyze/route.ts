import { getCurrentUser } from "@/lib/auth/current-user";
import { analyzeSchema } from "@/lib/validators/analysis";
import { analyzeText } from "@/lib/services/analysis.service";
import { parseBody, serverError, unauthorized } from "@/lib/http";

// The model call can take a few seconds. Vercel's default limit would be too short.
export const maxDuration = 30;

export async function POST(request: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        const body = await parseBody(request, analyzeSchema);
        if (!body.ok) return body.response;

        const outcome = await analyzeText(user.id, body.data.text);
        if (!outcome.ok) {
            if (outcome.reason === "RATE_LIMITED") {
                return Response.json(
                    { error: "Too many analyses in a short time. Please wait a while, or enter your data manually.", code: "RATE_LIMITED" },
                    { status: 429 },
                );
            }
            return Response.json(
                { error: "The analysis is unavailable right now. You can enter your data manually instead.", code: "ANALYSIS_FAILED" },
                { status: 502 },
            );
        }

        return Response.json({ analysis: outcome.analysis }, { status: 201 });
    } catch (error) {
        return serverError("Analyze failed", error);
    }
}