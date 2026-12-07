import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { deleteSession, readSession } from "@/lib/auth/session";
import { homePathFor } from "@/lib/routes";

// Where server pages send a visitor whose login cookie is still valid but whose
// account is suspended or deleted. Without it, /dashboard and /login send the
// visitor back and forth forever.
export async function GET(request: Request) {
    const session = await readSession();
    if (!session) return NextResponse.redirect(new URL("/login", request.url));

    const user = await getCurrentUser();
    if (user) {
        // A working login is never ended here, so another site cannot use this route to log someone out.
        return NextResponse.redirect(new URL(homePathFor(user.role), request.url));
    }

    await deleteSession();
    return NextResponse.redirect(new URL("/login?ended=1", request.url));
}