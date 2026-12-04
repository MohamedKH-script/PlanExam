"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { postJson } from "@/lib/api";

function messageFor(status: number): string {
    if (status === 409) return "Cet email est déjà utilisé. Essaie de te connecter.";
    if (status === 0) return "Impossible de joindre le serveur. Vérifie ta connexion.";
    return "Une erreur est survenue. Réessaie dans un instant.";
}

export function SignupForm() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<
        Record<string, string[] | undefined>
    >({});

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const email = String(form.get("email") ?? "");
        const password = String(form.get("password") ?? "");
        const major = String(form.get("major") ?? "").trim();

        setLoading(true);
        setFormError(null);
        setFieldErrors({});

        const registered = await postJson("/api/register", {
            firstName: String(form.get("firstName") ?? ""),
            lastName: String(form.get("lastName") ?? ""),
            email,
            password,
            // Optional field: leave it out instead of sending an empty string.
            major: major === "" ? undefined : major,
        });

        if (!registered.ok) {
            setLoading(false);
            if (registered.status === 400 && registered.error.fields) {
                setFieldErrors(registered.error.fields);
                return;
            }
            setFormError(messageFor(registered.status));
            return;
        }

        // /api/register creates the account but does not start a session.
        const loggedIn = await postJson("/api/login", { email, password });
        if (!loggedIn.ok) {
            // Account exists, only the automatic login failed.
            router.push("/login");
            return;
        }

        router.push("/dashboard");
        router.refresh();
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
            <div className="grid gap-4 sm:grid-cols-2">
                <Field
                    label="Prénom"
                    name="firstName"
                    autoComplete="given-name"
                    required
                    maxLength={60}
                    error={fieldErrors.firstName?.[0]}
                />
                <Field
                    label="Nom"
                    name="lastName"
                    autoComplete="family-name"
                    required
                    maxLength={60}
                    error={fieldErrors.lastName?.[0]}
                />
            </div>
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
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                hint="Au moins 8 caractères."
                error={fieldErrors.password?.[0]}
            />
            <Field
                label="Filière (optionnel)"
                name="major"
                maxLength={100}
                placeholder="Ex. Informatique"
                error={fieldErrors.major?.[0]}
            />
            <Button type="submit" loading={loading} className="mt-2 w-full">
                Créer mon compte
            </Button>
        </form>
    );
}