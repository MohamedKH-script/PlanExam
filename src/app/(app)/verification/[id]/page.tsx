import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { getAnalysis } from "@/lib/services/analysis.service";
import { listSubjects } from "@/lib/services/subjects.service";
import { AnalysisForm } from "@/components/describe/AnalysisForm";
import { AnalysisNotes } from "@/components/describe/AnalysisNotes";
import { BackLink } from "@/components/ui/BackLink";

export const metadata: Metadata = { title: "Review — PlanExam" };

export default async function VerificationPage({ params }: { params: Promise<{ id: string }> }) {
    const user = await requireUser();
    const { id } = await params;

    const analysis = await getAnalysis(user.id, id);
    if (!analysis) notFound(); // missing, someone else's, or not a successful analysis

    const subjects = await listSubjects(user.id);
    const today = new Date().toISOString().slice(0, 10); // UTC day, like the planning engine

    return (
        <div className="flex max-w-3xl flex-col gap-6">
            <BackLink href="/describe">Describe again</BackLink>
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Check what we understood
                </h1>
                <p className="mt-2 text-ink-secondary">
                    Correct anything that&apos;s wrong. Nothing is saved until you confirm.
                </p>
            </div>

            <AnalysisNotes assumptions={analysis.result.assumptions} rawText={analysis.rawText} />

            <AnalysisForm
                analysisId={analysis.id}
                initialSubjects={analysis.result.subjects}
                initialSlots={analysis.result.availability}
                existingNames={subjects.map((subject) => subject.name)}
                today={today}
            />
        </div>
    );
}