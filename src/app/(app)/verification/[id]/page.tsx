import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { getAnalysis } from "@/lib/services/analysis.service";
import { AnalysisReview } from "@/components/describe/AnalysisReview";
import { BackLink } from "@/components/ui/BackLink";

export const metadata: Metadata = { title: "Review — PlanExam" };

export default async function VerificationPage({ params }: { params: Promise<{ id: string }> }) {
    const user = await requireUser();
    const { id } = await params;

    const analysis = await getAnalysis(user.id, id);
    if (!analysis) notFound(); // missing, someone else's, or not a successful analysis

    return (
        <div className="flex max-w-2xl flex-col gap-4">
            <BackLink href="/describe">Describe again</BackLink>
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Check what we understood
                </h1>
                <p className="mt-2 text-ink-secondary">
                    Nothing is saved yet. Editing and saving come in the next step.
                </p>
            </div>
            <AnalysisReview result={analysis.result} rawText={analysis.rawText} />
        </div>
    );
}