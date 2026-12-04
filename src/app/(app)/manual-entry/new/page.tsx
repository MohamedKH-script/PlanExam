import type { Metadata } from "next";
import { BackLink } from "@/components/ui/BackLink";
import { SubjectForm } from "@/components/subjects/SubjectForm";

export const metadata: Metadata = { title: "Add subject — PlanExam" };

export default function NewSubjectPage() {
    return (
        <div className="flex max-w-xl flex-col gap-4">
            <BackLink href="/manual-entry">Subjects</BackLink>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
                Add a subject
            </h1>
            <SubjectForm />
        </div>
    );
}