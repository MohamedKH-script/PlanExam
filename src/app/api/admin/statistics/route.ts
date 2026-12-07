import { requireAdminApi } from "@/lib/auth/admin";
import { getStatistics } from "@/lib/services/admin.service";
import { serverError } from "@/lib/http";

export async function GET() {
    try {
        const admin = await requireAdminApi();
        if (!admin.ok) return admin.response;

        return Response.json({ statistics: await getStatistics() });
    } catch (error) {
        return serverError("Read statistics failed", error);
    }
}