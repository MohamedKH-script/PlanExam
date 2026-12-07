import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in — PlanExam" };

export default async function LoginPage({
                                            searchParams,
                                        }: {
    searchParams: Promise<{ ended?: string }>;
}) {
    const { ended } = await searchParams;

    return (
        <AuthShell
            title="Welcome back"
            subtitle="Log in to get back to your revision plan."
            footer={
                <>
                    Don&apos;t have an account yet?{" "}
                    <Link
                        href="/signup"
                        className="font-medium text-teal-deep underline-offset-4 hover:underline"
                    >
                        Create one
                    </Link>
                </>
            }
        >
            {ended && (
                <p
                    role="status"
                    className="mb-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                    Your session has ended because this account was suspended or removed. If you think
                    that&apos;s a mistake, contact an administrator.
                </p>
            )}
            <LoginForm />
        </AuthShell>
    );
}