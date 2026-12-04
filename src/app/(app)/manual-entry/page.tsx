import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/current-user";
import { listSubjects } from "@/lib/services/subjects.service";
import { SubjectCard } from "@/components/subjects/SubjectCard";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { toSubjectDTO } from "@/lib/subjects";

export const metadata: Metadata = { title: "Manual entry — PlanExam" };

export default async function ManualEntryPage() {
    const user = await requireUser();
    const subjects = (await listSubjects(user.id)).map(toSubjectDTO);
    const now = new Date().toISOString();

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-display text-3xl font-semibold tracking-tight">
                        Manual entry
                    </h1>
                    <p className="mt-2 max-w-xl text-ink-secondary">
                        Add the subjects you&apos;re revising for. Your plan is built from
                        their coefficient, difficulty and exam date.
                    </p>
                </div>
                <ButtonLink href="/manual-entry/new">+ Add subject</ButtonLink>
            </div>

            <section aria-labelledby="subjects-heading" className="flex flex-col gap-4">
                <h2 id="subjects-heading" className="text-xl font-medium">
                    Subjects{" "}
                    <span className="text-base font-normal text-ink-secondary">
            ({subjects.length})
          </span>
                </h2>

                {subjects.length === 0 ? (
                    <Card className="flex flex-col items-center gap-3 text-center">
                        <p className="font-medium">No subjects yet</p>
                        <p className="text-sm text-ink-secondary">
                            Add your first subject to start building your plan.
                        </p>
                        <ButtonLink href="/manual-entry/new">Add your first subject</ButtonLink>
                    </Card>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {subjects.map((subject) => (
                            <SubjectCard key={subject.id} subject={subject} now={now} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}