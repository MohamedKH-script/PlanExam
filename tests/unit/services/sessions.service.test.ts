import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
    prisma: { session: { findFirst: vi.fn(), update: vi.fn() } },
}));

import { prisma } from "@/lib/db/prisma";
import { updateSessionStatus } from "@/lib/services/sessions.service";

beforeEach(() => {
    vi.resetAllMocks();
});

describe("updateSessionStatus", () => {
    it("returns null and changes nothing when the session is not the user's", async () => {
        vi.mocked(prisma.session.findFirst).mockResolvedValue(null);

        const result = await updateSessionStatus("u1", "s1", { status: "DONE" });

        expect(result).toBeNull();
        expect(prisma.session.update).not.toHaveBeenCalled();
    });

    it("checks ownership through the plan, then updates the status", async () => {
        vi.mocked(prisma.session.findFirst).mockResolvedValue({ id: "s1" } as never);
        vi.mocked(prisma.session.update).mockResolvedValue({ id: "s1", status: "MISSED" } as never);

        await updateSessionStatus("u1", "s1", { status: "MISSED" });

        expect(prisma.session.findFirst).toHaveBeenCalledWith({
            where: { id: "s1", plan: { userId: "u1" } },
            select: { id: true },
        });
        expect(prisma.session.update).toHaveBeenCalledWith(
            expect.objectContaining({ where: { id: "s1" }, data: { status: "MISSED" } }),
        );
    });
});