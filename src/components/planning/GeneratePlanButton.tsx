"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/api";
import type { SessionDTO } from "@/lib/plan";

type PlanResponse = {
    summary: { created: number; kept: number; removed: number };
    sessions: SessionDTO[];
};

type Problem = { message: string; subjects: boolean; availability: boolean };

const helpLink =
    "inline-flex min-h-11 items-center font-medium underline underline-offset-4";

export function GeneratePlanButton({ hasPlan }: { hasPlan: boolean }) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [problem, setProblem] = useState<Problem | null>(null);

    async function generate() {
        setLoading(true);
        setProblem(null);

        const result = await postJson<PlanResponse>("/api/plans/generate");
        setLoading(false);

        if (result.ok) {
            // The call can succeed and still plan nothing (e.g. every exam is past).
            if (result.data.sessions.length === 0) {
                setProblem({
                    message:
                        "No study time fits before your exams. Check your exam dates and availability.",
                    subjects: true,
                    availability: true,
                });
                return;
            }
            router.refresh();
            return;
        }
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        setProblem({
            message:
                result.status === 0
                    ? "Can't reach the server. Check your connection."
                    : (result.error.error ?? "Something went wrong. Please try again."),
            subjects: result.error.reason === "NO_SUBJECTS",
            availability: result.error.reason === "NO_AVAILABILITY",
        });
    }

    return (
        <div className="flex flex-col gap-3">
            <div>
                <Button onClick={generate} loading={loading}>
                    {hasPlan ? "Update plan" : "Generate my plan"}
                </Button>
            </div>

            {problem && (
                <div
                    role="alert"
                    className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                    <p>{problem.message}</p>
                    {(problem.subjects || problem.availability) && (
                        <p className="mt-1 flex flex-wrap gap-x-5">
                            {problem.subjects && (
                                <Link href="/manual-entry" className={helpLink}>
                                    Go to subjects
                                </Link>
                            )}
                            {problem.availability && (
                                <Link href="/availability" className={helpLink}>
                                    Go to availability
                                </Link>
                            )}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}