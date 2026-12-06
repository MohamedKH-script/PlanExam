import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/current-user";
import { listAvailabilities } from "@/lib/services/availability.service";
import { listSessions } from "@/lib/services/plans.service";
import { listSubjects } from "@/lib/services/subjects.service";
import { ExamCountdowns } from "@/components/dashboard/ExamCountdowns";
import { GetStarted } from "@/components/dashboard/GetStarted";
import { OverdueCard } from "@/components/dashboard/OverdueCard";
import { ProgressCard } from "@/components/dashboard/ProgressCard";
import { TodayCard } from "@/components/dashboard/TodayCard";
import {
    nextSession,
    overdueSessions,
    setupSteps,
    subjectProgress,
    todaySessions,
    upcomingExams,
} from "@/lib/dashboard";
import { toSessionDTO } from "@/lib/plan";
import { toSubjectDTO } from "@/lib/subjects";

export const metadata: Metadata = { title: "Dashboard — PlanExam" };

export default async function DashboardPage() {
    const user = await requireUser();

    const [subjectRows, slots, sessionRows] = await Promise.all([
        listSubjects(user.id),
        listAvailabilities(user.id),
        listSessions(user.id),
    ]);

    const subjects = subjectRows.map(toSubjectDTO);
    const sessions = sessionRows.map(toSessionDTO);
    const now = new Date().toISOString();
    const today = now.slice(0, 10); // UTC day, like the planning engine

    const steps = setupSteps({
        subjects: subjects.length,
        availabilitySlots: slots.length,
        sessions: sessions.length,
    });
    const setupDone = steps.every((step) => step.done);

    const exams = upcomingExams(subjects, now);
    // Progress only for subjects whose exam is still ahead.
    const activeIds = new Set(exams.map((exam) => exam.id));
    const progress = subjectProgress(
        subjects.filter((subject) => activeIds.has(subject.id)),
        sessions,
    );

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Hello {user.firstName} 👋
                </h1>
                <p className="mt-2 max-w-xl text-ink-secondary">
                    {setupDone ? "Here is what's coming up." : "Let's set up your revision plan."}
                </p>
            </div>

            {!setupDone && <GetStarted steps={steps} />}

            <OverdueCard sessions={overdueSessions(sessions, now)} />

            <div className="grid gap-6 lg:grid-cols-2">
                <TodayCard
                    today={today}
                    todays={todaySessions(sessions, today)}
                    next={nextSession(sessions, now)}
                    hasPlan={sessions.length > 0}
                />
                <ExamCountdowns exams={exams} />
            </div>

            <ProgressCard progress={progress} />
        </div>
    );
}