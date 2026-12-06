import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/current-user";
import { DescribeForm } from "@/components/describe/DescribeForm";

export const metadata: Metadata = { title: "Describe — PlanExam" };

export default async function DescribePage() {
    await requireUser();

    return (
        <div className="flex max-w-2xl flex-col gap-6">
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Describe your situation
                </h1>
                <p className="mt-2 text-ink-secondary">
                    Write it the way you would tell a friend. We&apos;ll pick out your subjects and free hours,
                    and you check them before anything is saved.
                </p>
            </div>

            <DescribeForm />

            <p className="text-sm text-ink-secondary">
                Prefer to fill it in yourself?{" "}
                <Link
                    href="/manual-entry"
                    className="inline-flex min-h-11 items-center font-medium text-teal-deep underline underline-offset-4"
                >
                    Use manual entry
                </Link>
            </p>
        </div>
    );
}