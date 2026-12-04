import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Sign up — PlanExam" };

export default function SignupPage() {
    return (
        <AuthShell
            title="Create your account"
            subtitle="It only takes a few seconds to start planning your revision."
            footer={
                <>
                    Already registered?{" "}
                    <Link
                        href="/login"
                        className="font-medium text-teal-deep underline-offset-4 hover:underline"
                    >
                        Log in
                    </Link>
                </>
            }
        >
            <SignupForm />
        </AuthShell>
    );
}