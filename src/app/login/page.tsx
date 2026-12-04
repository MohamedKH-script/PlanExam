import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Connexion — PlanExam" };

export default function LoginPage() {
    return (
        <AuthShell
            title="Content de te revoir"
            subtitle="Connecte-toi pour retrouver ton planning de révision."
            footer={
                <>
                    Pas encore de compte ?{" "}
                    <Link
                        href="/signup"
                        className="font-medium text-teal-deep underline-offset-4 hover:underline"
                    >
                        Créer un compte
                    </Link>
                </>
            }
        >
            <LoginForm />
        </AuthShell>
    );
}