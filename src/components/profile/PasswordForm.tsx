"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { putJson } from "@/lib/api";

function messageFor(status: number): string {
    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 0) return "Can't reach the server. Check your connection.";
    return "Something went wrong. Please try again in a moment.";
}

export function PasswordForm() {
    const [loading, setLoading] = useState(false);
    const [saved, setSaved] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        // The form element is not available after an await, so keep it now.
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        const currentPassword = String(form.get("currentPassword") ?? "");
        const newPassword = String(form.get("newPassword") ?? "");
        const confirmPassword = String(form.get("confirmPassword") ?? "");

        setSaved(false);
        setFormError(null);
        setFieldErrors({});

        // Checked here because the server never sees the confirmation field.
        if (newPassword !== confirmPassword) {
            setFieldErrors({ confirmPassword: ["The two passwords don't match"] });
            return;
        }

        setLoading(true);
        const result = await putJson("/api/me/password", { currentPassword, newPassword });
        setLoading(false);

        if (!result.ok) {
            if (result.status === 400 && result.error.fields) {
                setFieldErrors(result.error.fields);
                return;
            }
            setFormError(messageFor(result.status));
            return;
        }

        // Empty the fields: a password should not stay on the screen.
        formElement.reset();
        setSaved(true);
    }

    return (
        <form onSubmit={onSubmit} onChange={() => setSaved(false)} className="flex flex-col gap-4">
            {formError && (
                <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                    {formError}
                </p>
            )}
            {saved && (
                <p role="status" className="rounded-2xl bg-chip px-4 py-3 text-sm font-medium text-teal-deep">
                    Your password has been changed.
                </p>
            )}
            <Field
                label="Current password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                error={fieldErrors.currentPassword?.[0]}
            />
            <Field
                label="New password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                hint="At least 8 characters."
                error={fieldErrors.newPassword?.[0]}
            />
            <Field
                label="Confirm new password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                error={fieldErrors.confirmPassword?.[0]}
            />
            <Button type="submit" loading={loading} className="mt-2 self-start">
                Change password
            </Button>
        </form>
    );
}
