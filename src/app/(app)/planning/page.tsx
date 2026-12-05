import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/current-user";
import { listSessions } from "@/lib/services/plans.service";
import { toSessionDTO } from "@/lib/plan";
import { GeneratePlanButton } from "@/components/planning/GeneratePlanButton";
import { PlanCalendar } from "@/components/planning/PlanCalendar";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = { title: "Planning — PlanExam" };

export default async function PlanningPage() {
    const user = await requireUser();
    const sessions = (await listSessions(user.id)).map(toSessionDTO);
    const hasPlan = sessions.length > 0;

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-display text-3xl font-semibold tracking-tight">
                        Planning
                    </h1>
                    <p className="mt-2 max-w-xl text-ink-secondary">
                        {hasPlan
                            ? "Updating keeps past and completed sessions and rebuilds the rest."
                            : "Generate a revision plan from your subjects and weekly availability."}
                    </p>
                </div>
                {hasPlan && <GeneratePlanButton hasPlan />}
            </div>

            {hasPlan ? (
                <PlanCalendar sessions={sessions} now={new Date().toISOString()} />
            ) : (
                <Card className="flex flex-col items-center gap-3 text-center">
                    <p className="font-medium">No plan yet</p>
                    <p className="max-w-md text-sm text-ink-secondary">
                        Make sure you&apos;ve added your subjects and picked your free
                        hours, then generate your plan.
                    </p>
                    <GeneratePlanButton hasPlan={false} />
                </Card>
            )}
        </div>
    );
}