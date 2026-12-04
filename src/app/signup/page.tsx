import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Inscription — PlanExam" };

export default function SignupPage() {
    return (
        <AuthShell
            title="Crée ton compte"
            subtitle="Quelques secondes pour commencer à planifier tes révisions."
            footer={
                <>
                    Déjà inscrit ?{" "}
                    <Link
                        href="/login"
                        className="font-medium text-teal-deep underline-offset-4 hover:underline"
                    >
                        Se connecter
                    </Link>
                </>
            }
        >
            <SignupForm />
        </AuthShell>
    );
}