import { prisma } from "@/lib/db/prisma";
import type { UpdateSessionInput } from "@/lib/validators/sessions";

/** Returns null when the session does not exist or belongs to someone else. */
export async function updateSessionStatus(userId: string, id: string, input: UpdateSessionInput) {
    // A session has no userId of its own: ownership goes through its plan.
    const owned = await prisma.session.findFirst({
        where: { id, plan: { userId } },
        select: { id: true },
    });
    if (!owned) return null;

    return prisma.session.update({
        where: { id },
        data: { status: input.status },
        include: { subject: { select: { name: true, color: true } } },
    });
}