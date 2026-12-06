"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ColorDot } from "@/components/subjects/ColorDot";
import { patchJson } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
    formatDayHeading,
    formatDuration,
    formatTimeRange,
    sessionMinutes,
} from "@/lib/calendar";
import type { SessionStatus } from "@/lib/engine/types";
import type { SessionDTO } from "@/lib/plan";

const STATUSES: Array<{ value: SessionStatus; label: string }> = [
    { value: "PLANNED", label: "Planned" },
    { value: "DONE", label: "Done" },
    { value: "MISSED", label: "Missed" },
];

type Props = {
    /** The session to show, or null to keep the panel closed. */
    session: SessionDTO | null;
    onCloseAction: () => void;
};

export function SessionDialog({ session, onCloseAction }: Props) {
    const router = useRouter();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [saving, setSaving] = useState<SessionStatus | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Open and close the native <dialog> to match the selected session.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (session && !dialog.open) dialog.showModal();
        if (!session && dialog.open) dialog.close();
    }, [session]);

    async function choose(status: SessionStatus) {
        if (!session || status === session.status) return;

        setSaving(status);
        setError(null);
        const result = await patchJson(`/api/sessions/${session.id}`, { status });
        setSaving(null);

        if (result.ok) {
            router.refresh(); // the calendar re-renders with the new status
            onCloseAction();
            return;
        }
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        if (result.status === 404) {
            setError("This session no longer exists.");
            router.refresh();
            return;
        }
        setError(
            result.status === 0
                ? "Can't reach the server. Check your connection."
                : "Couldn't update this session. Please try again.",
        );
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="session-dialog-title"
            onClose={() => {
                setError(null);
                onCloseAction();
            }}
            // A click on the dark backdrop targets the dialog element itself.
            onClick={(event) => {
                if (event.target === event.currentTarget) event.currentTarget.close();
            }}
            className="m-auto w-[min(92vw,26rem)] rounded-card border border-white bg-white p-0 text-ink shadow-shell backdrop:bg-ink/40"
        >
            {session && (
                <div className="flex flex-col gap-5 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <ColorDot color={session.color} className="size-4" />
                            <h2
                                id="session-dialog-title"
                                className="truncate font-display text-xl font-semibold"
                            >
                                {session.subjectName}
                            </h2>
                        </div>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => dialogRef.current?.close()}
                            className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-full text-lg hover:bg-chip/60"
                        >
                            ✕
                        </button>
                    </div>

                    <p className="text-sm text-ink-secondary">
                        {formatDayHeading(session.start.slice(0, 10))} ·{" "}
                        {formatTimeRange(session.start, session.end)} ·{" "}
                        {formatDuration(sessionMinutes(session))}
                    </p>

                    <div role="group" aria-label="Session status" className="grid grid-cols-3 gap-2">
                        {STATUSES.map(({ value, label }) => {
                            const active = session.status === value;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={active}
                                    disabled={saving !== null}
                                    onClick={() => choose(value)}
                                    className={cn(
                                        "min-h-11 rounded-full border text-sm font-medium transition-colors",
                                        "disabled:cursor-not-allowed disabled:opacity-60",
                                        active
                                            ? "border-pill-black bg-pill-black text-white"
                                            : "border-ink/15 bg-white hover:bg-chip/50",
                                    )}
                                >
                                    {saving === value ? "Saving…" : label}
                                </button>
                            );
                        })}
                    </div>

                    {error && (
                        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                            {error}
                        </p>
                    )}

                    <p className="text-xs text-ink-secondary">
                        After marking a session as missed, use “Update plan” to rebalance the rest of your plan.
                    </p>
                </div>
            )}
        </dialog>
    );
}