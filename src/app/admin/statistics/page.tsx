import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/current-user";
import { getStatistics } from "@/lib/services/admin.service";
import { SignupsChart } from "@/components/admin/SignupsChart";
import { StatCard } from "@/components/admin/StatCard";
import { Card } from "@/components/ui/Card";
import { percentOf } from "@/lib/admin";

export const metadata: Metadata = { title: "Statistics — PlanExam admin" };

export default async function AdminStatisticsPage() {
    await requireAdmin();
    const { users, subjects, sessions, analyses, signupsPerDay } = await getStatistics();

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">Statistics</h1>
                <p className="mt-2 max-w-xl text-ink-secondary">How PlanExam is being used. Days are in UTC.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard title="Users" value={users.total}>
                    <p>
                        {users.students} {users.students === 1 ? "student" : "students"} · {users.admins}{" "}
                        {users.admins === 1 ? "admin" : "admins"}
                    </p>
                    <p>{users.newLast7Days} joined in the last 7 days</p>
                    <p>{users.suspended} suspended</p>
                </StatCard>

                <StatCard title="Students with subjects" value={`${percentOf(users.withSubjects, users.students)}%`}>
                    <p>
                        {users.withSubjects} of {users.students} students
                    </p>
                    <p>{subjects.total} subjects in total</p>
                </StatCard>

                <StatCard title="Students with a plan" value={`${percentOf(users.withPlan, users.students)}%`}>
                    <p>
                        {users.withPlan} of {users.students} students
                    </p>
                </StatCard>

                <StatCard title="Sessions" value={sessions.total}>
                    <p>
                        {sessions.done} done ({percentOf(sessions.done, sessions.total)}%)
                    </p>
                    <p>{sessions.missed} missed</p>
                    <p>{sessions.planned} still planned</p>
                </StatCard>

                <StatCard title="AI analyses" value={analyses.total}>
                    <p>
                        {analyses.successRate === null ? "No analyses yet" : `${analyses.successRate}% succeeded`}
                    </p>
                    <p>{analyses.failed} failed</p>
                    <p>{analyses.last7Days} in the last 7 days</p>
                </StatCard>
            </div>

            <Card className="flex flex-col gap-4">
                <h2 className="text-xl font-medium">Signups per day</h2>
                <SignupsChart days={signupsPerDay} />
            </Card>
        </div>
    );
}