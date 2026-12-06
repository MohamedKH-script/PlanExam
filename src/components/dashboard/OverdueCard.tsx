"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColorDot } from "@/components/subjects/ColorDot";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { patchJson } from "@/lib/api";
import {
    formatDayHeading,
    formatDuration,
    formatTimeRange,
    sessionMinutes,
} from "@/lib/calendar";
import type { SessionStatus } from "@/lib/engine/types";
import type { SessionDTO } from "@/lib/plan";

const MAX_SHOWN = 5;

/** Past sessions nobody has marked yet. Disappears once they are all marked. */
export function OverdueCard({ sessions }: { sessions: SessionDTO[] }) {
    const router = useRouter();
    const [pendingId, setPendingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    if (sessions.length === 0) return null;

    // Most recent first: those are the ones you remember.
    const shown = [...sessions].sort((a, b) => b.start.localeCompare(a.start)).slice(0, MAX_SHOWN);
    const hidden = sessions.length - shown.length;

    async function mark(id: string, status: SessionStatus) {
        setPendingId(id);
        setError(null);
        const result = await patchJson(`/api/sessions/${id}`, { status });
        setPendingId(null);

        // 404 means the session is already gone: refreshing shows the truth either way.
        if (result.ok || result.status === 404) {
            router.refresh();
            return;
        }
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        setError(
            result.status === 0
                ? "Can't reach the server. Check your connection."
                : "Couldn't update this session. Please try again.",
        );
    }

    return (
        <Card className="flex flex-col gap-4">
            <div>
                <h2 className="text-xl font-medium">Did you do these?</h2>
                <p className="text-sm text-ink-secondary">
                    {sessions.length === 1
                        ? "1 past session isn't marked yet."
                        : `${sessions.length} past sessions aren't marked yet.`}{" "}
                    Your progress stays accurate when you tell us.
                </p>
            </div>

            <ul className="flex flex-col gap-2">
                {shown.map((session) => (
                    <li
                        key={session.id}
                        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-white bg-white/70 px-3.5 py-3"
                    >
                        <ColorDot color={session.color} className="size-3.5" />
                        <div className="min-w-0 flex-1 basis-40">
                            <p className="truncate text-sm font-medium">{session.subjectName}</p>
                            <p className="text-xs tabular-nums text-ink-secondary">
                                {formatDayHeading(session.start.slice(0, 10))} ·{" "}
                                {formatTimeRange(session.start, session.end)} ·{" "}
                                {formatDuration(sessionMinutes(session))}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="frosted"
                                disabled={pendingId !== null}
                                aria-label={`Mark ${session.subjectName} on ${formatDayHeading(session.start.slice(0, 10))} as done`}
                                onClick={() => mark(session.id, "DONE")}
                            >
                                {pendingId === session.id ? "Saving…" : "Done"}
                            </Button>
                            <Button
                                variant="frosted"
                                disabled={pendingId !== null}
                                aria-label={`Mark ${session.subjectName} on ${formatDayHeading(session.start.slice(0, 10))} as missed`}
                                onClick={() => mark(session.id, "MISSED")}
                            >
                                Missed
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>

            {error && (
                <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                    {error}
                </p>
            )}

            {hidden > 0 && (
                <p className="text-sm text-ink-secondary">
                    Showing the 5 most recent.{" "}
                    <Link
                        href="/planning"
                        className="inline-flex min-h-11 items-center font-medium text-teal-deep underline underline-offset-4"
                    >
                        See the rest in planning
                    </Link>
                </p>
            )}
        </Card>
    );
}