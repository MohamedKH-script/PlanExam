import { z } from "zod";
import { loginSchema } from "@/lib/validators/auth";
import { loginUser } from "@/lib/services/auth.service";
import { createSession } from "@/lib/auth/session";

export async function POST(request: Request) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
        return Response.json(
            { error: "Invalid data", fields: z.flattenError(parsed.error).fieldErrors },
            { status: 400 },
        );
    }

    try {
        const result = await loginUser(parsed.data);

        if (!result.ok) {
            if (result.error === "ACCOUNT_SUSPENDED") {
                return Response.json({ error: "This account has been suspended" }, { status: 403 });
            }
            return Response.json({ error: "Invalid email or password" }, { status: 401 });
        }

        await createSession({ userId: result.user.id, role: result.user.role });
        return Response.json({ user: result.user }, { status: 200 });
    } catch (error) {
        console.error("Login failed", error);
        return Response.json({ error: "Something went wrong" }, { status: 500 });
    }
}