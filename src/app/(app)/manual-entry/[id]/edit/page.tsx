import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { findSubject } from "@/lib/services/subjects.service";
import { BackLink } from "@/components/ui/BackLink";
import { SubjectForm } from "@/components/subjects/SubjectForm";
import { toSubjectDTO } from "@/lib/subjects";

export const metadata: Metadata = { title: "Edit subject — PlanExam" };

export default async function EditSubjectPage({
                                                  params,
                                              }: {
    params: Promise<{ id: string }>;
}) {
    const user = await requireUser();
    const { id } = await params;

    const row = await findSubject(user.id, id);
    if (!row) notFound(); // missing, or someone else's subject

    return (
        <div className="flex max-w-xl flex-col gap-4">
            <BackLink href="/manual-entry">Subjects</BackLink>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
                Edit {row.name}
            </h1>
            <SubjectForm subject={toSubjectDTO(row)} />
        </div>
    );
}