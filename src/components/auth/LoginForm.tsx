"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { postJson } from "@/lib/api";

function messageFor(status: number): string {
    if (status === 401) return "Email ou mot de passe incorrect.";
    if (status === 403) return "Ce compte a été suspendu.";
    if (status === 0) return "Impossible de joindre le serveur. Vérifie ta connexion.";
    return "Une erreur est survenue. Réessaie dans un instant.";
}

export function LoginForm() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<
        Record<string, string[] | undefined>
    >({});

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        setLoading(true);
        setFormError(null);
        setFieldErrors({});

        const result = await postJson("/api/login", {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
        });

        if (result.ok) {
            router.push("/dashboard");
            router.refresh();
            return;
        }

        setLoading(false);
        if (result.status === 400 && result.error.fields) {
            setFieldErrors(result.error.fields);
            return;
        }
        setFormError(messageFor(result.status));
    }

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {formError && (
                <p
                    role="alert"
                    className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                    {formError}
                </p>
            )}
            <Field
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                required
                error={fieldErrors.email?.[0]}
            />
            <Field
                label="Mot de passe"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                error={fieldErrors.password?.[0]}
            />
            <Button type="submit" loading={loading} className="mt-2 w-full">
                Se connecter
            </Button>
        </form>
    );
}