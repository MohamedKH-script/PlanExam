import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decideAccess } from "@/lib/auth/access";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import {cookies} from "next/headers";

export async function proxy(req: NextRequest) {
    const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
    const decision = decideAccess(req.nextUrl.pathname , session)
    if(decision.type === "redirect"){
        return NextResponse.redirect(new URL(decision.to , req.url));
    }
    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};