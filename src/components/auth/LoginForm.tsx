"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { postJson } from "@/lib/api";
import { homePathFor, type AppRole } from "@/lib/routes";

function messageFor(status: number): string {
    if (status === 401) return "Incorrect email or password.";
    if (status === 403) return "This account has been suspended.";
    if (status === 0) return "Can't reach the server. Check your connection.";
    return "Something went wrong. Please try again in a moment.";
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

        const result = await postJson<{ user: { role: AppRole } }>("/api/login", {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
        });

        if (result.ok) {
            router.push(homePathFor(result.data.user.role));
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
                label="Password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                error={fieldErrors.password?.[0]}
            />
            <Button type="submit" loading={loading} className="mt-2 w-full">
                Log in
            </Button>
        </form>
    );
}