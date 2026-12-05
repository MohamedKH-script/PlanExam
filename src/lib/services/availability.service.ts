import { prisma } from "@/lib/db/prisma";
import type { AvailabilityInput } from "@/lib/validators/availability";

export function listAvailabilities(userId: string) {
    return prisma.availability.findMany({
        where: { userId },
        orderBy: [{ dayOfWeek: "asc" }, { startMinutes: "asc" }],
    });
}

export async function replaceAvailabilities(userId: string, input: AvailabilityInput) {
    await prisma.$transaction([
        prisma.availability.deleteMany({ where: { userId } }),
        prisma.availability.createMany({
            data: input.slots.map((slot) => ({ ...slot, userId })),
        }),
    ]);
    return listAvailabilities(userId);
}