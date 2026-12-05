import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/current-user";
import { listAvailabilities } from "@/lib/services/availability.service";
import { AvailabilityGrid } from "@/components/availability/AvailabilityGrid";

export const metadata: Metadata = { title: "Availability — PlanExam" };

export default async function AvailabilityPage() {
    const user = await requireUser();
    const rows = await listAvailabilities(user.id);

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Availability
                </h1>
                <p className="mt-2 max-w-xl text-ink-secondary">
                    Tap the hours you can study each week. Tap a day name to select or
                    clear the whole day. Your plan only uses the hours you pick here.
                </p>
            </div>

            <AvailabilityGrid
                initialSlots={rows.map((r) => ({
                    dayOfWeek: r.dayOfWeek,
                    startMinutes: r.startMinutes,
                    endMinutes: r.endMinutes,
                }))}
            />
        </div>
    );
}