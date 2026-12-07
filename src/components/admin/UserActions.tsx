"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { deleteJson, patchJson } from "@/lib/api";

type Props = { id: string; name: string; suspended: boolean };

export function UserActions({ id, name, suspended }: Props) {
    const router = useRouter();
    const [confirming, setConfirming] = useState(false);
    const [pending, setPending] = useState<"suspend" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);

    function fail(status: number, message?: string) {
        if (status === 401) {
            router.push("/login");
            return;
        }
        setError(
            status === 0
                ? "Can't reach the server. Check your connection."
                : (message ?? "Something went wrong. Please try again."),
        );
    }

    async function toggleSuspended() {
        setPending("suspend");
        setError(null);
        const result = await patchJson(`/api/admin/users/${id}`, { suspended: !suspended });
        setPending(null);

        if (result.ok) {
            router.refresh();
            return;
        }
        fail(result.status, result.error.error);
    }

    async function remove() {
        setPending("delete");
        setError(null);
        const result = await deleteJson(`/api/admin/users/${id}`);

        // 404 means the user is already gone: refreshing shows the truth either way.
        if (result.ok || result.status === 404) {
            router.refresh();
            return;
        }
        setPending(null);
        fail(result.status, result.error.error);
    }

    return (
        <div className="flex flex-col gap-3">
            {confirming ? (
                <div
                    role="group"
                    aria-label={`Confirm deletion of ${name}`}
                    className="flex flex-col gap-3 rounded-2xl bg-danger-soft p-4"
                >
                    <p className="text-sm text-danger">
                        Delete {name} permanently? Their subjects, availability, plans, sessions and analyses are
                        deleted with them. This can&apos;t be undone.
                    </p>
                    <div className="flex gap-2">
                        <Button
                            variant="frosted"
                            autoFocus
                            disabled={pending !== null}
                            onClick={() => {
                                setError(null);
                                setConfirming(false);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button variant="danger" loading={pending === "delete"} onClick={remove}>
                            Delete
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="frosted"
                        loading={pending === "suspend"}
                        disabled={pending !== null}
                        aria-label={`${suspended ? "Reactivate" : "Suspend"} ${name}`}
                        onClick={toggleSuspended}
                    >
                        {suspended ? "Reactivate" : "Suspend"}
                    </Button>
                    <Button
                        variant="frosted"
                        disabled={pending !== null}
                        aria-label={`Delete ${name}`}
                        onClick={() => setConfirming(true)}
                    >
                        Delete
                    </Button>
                </div>
            )}

            {error && (
                <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}