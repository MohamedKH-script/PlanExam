"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { patchJson } from "@/lib/api";

type Props = {
    profile: { firstName: string; lastName: string; email: string; major: string | null };
};

function messageFor(status: number): string {
    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 0) return "Can't reach the server. Check your connection.";
    return "Something went wrong. Please try again in a moment.";
}

export function ProfileForm({ profile }: Props) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [saved, setSaved] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        setLoading(true);
        setSaved(false);
        setFormError(null);
        setFieldErrors({});

        const result = await patchJson("/api/me", {
            firstName: String(form.get("firstName") ?? ""),
            lastName: String(form.get("lastName") ?? ""),
            // An empty string tells the server to clear the major.
            major: String(form.get("major") ?? "").trim(),
        });
        setLoading(false);

        if (!result.ok) {
            if (result.status === 400 && result.error.fields) {
                setFieldErrors(result.error.fields);
                return;
            }
            setFormError(messageFor(result.status));
            return;
        }

        setSaved(true);
        // Reloads the server components, so the name in the header changes too.
        router.refresh();
    }

    return (
        // Editing a field hides the "saved" message: it no longer matches the screen.
        <form onSubmit={onSubmit} onChange={() => setSaved(false)} className="flex flex-col gap-4">
            {formError && (
                <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                    {formError}
                </p>
            )}
            {saved && (
                <p role="status" className="rounded-2xl bg-chip px-4 py-3 text-sm font-medium text-teal-deep">
                    Your details have been saved.
                </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                <Field
                    label="First name"
                    name="firstName"
                    autoComplete="given-name"
                    defaultValue={profile.firstName}
                    required
                    maxLength={60}
                    error={fieldErrors.firstName?.[0]}
                />
                <Field
                    label="Last name"
                    name="lastName"
                    autoComplete="family-name"
                    defaultValue={profile.lastName}
                    required
                    maxLength={60}
                    error={fieldErrors.lastName?.[0]}
                />
            </div>
            <Field
                label="Email"
                name="email"
                type="email"
                value={profile.email}
                readOnly
                hint="Your email is your login, so it can't be changed here."
            />
            <Field
                label="Major (optional)"
                name="major"
                defaultValue={profile.major ?? ""}
                maxLength={100}
                placeholder="e.g. Computer Science"
                error={fieldErrors.major?.[0]}
            />
            <Button type="submit" loading={loading} className="mt-2 self-start">
                Save changes
            </Button>
        </form>
    );
}
