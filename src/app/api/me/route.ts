import { getCurrentUser } from "@/lib/auth/current-user";

// Tells the browser who is logged in.
export async function GET() {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Not authenticated" }, { status: 401 });
    return Response.json({ user });
}