import { deleteSession } from "@/lib/auth/session";

// POST only: a link or an image on another site cannot log someone out with a GET request.
export async function POST() {
    await deleteSession();
    return Response.json({ ok: true });
}