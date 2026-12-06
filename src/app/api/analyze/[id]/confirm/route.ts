import { getCurrentUser } from "@/lib/auth/current-user";
import { confirmAnalysisSchema } from "@/lib/validators/confirm-analysis";
import { applyAnalysis, getAnalysis } from "@/lib/services/analysis.service";
import { notFound, parseBody, serverError, unauthorized } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
    try {
        const user = await getCurrentUser();
        if (!user) return unauthorized();

        // The analysis must exist and be this user's own.
        const { id } = await params;
        const analysis = await getAnalysis(user.id, id);
        if (!analysis) return notFound("Analysis");

        const body = await parseBody(request, confirmAnalysisSchema);
        if (!body.ok) return body.response;

        return Response.json(await applyAnalysis(user.id, body.data));
    } catch (error) {
        return serverError("Confirm analysis failed", error);
    }
}