import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in — PlanExam" };

export default function LoginPage() {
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
            <LoginForm />
        </AuthShell>
    );
}