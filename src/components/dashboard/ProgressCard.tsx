import Link from "next/link";
import { ColorDot } from "@/components/subjects/ColorDot";
import { Card } from "@/components/ui/Card";
import { formatDuration } from "@/lib/calendar";
import { subjectAccentColor } from "@/lib/colors";
import type { SubjectProgress } from "@/lib/dashboard";

export function ProgressCard({ progress }: { progress: SubjectProgress[] }) {
    return (
        <Card className="flex flex-col gap-4">
            <div>
                <h2 className="text-xl font-medium">Progress</h2>
                <p className="text-sm text-ink-secondary">
                    Time done out of the time planned, for each subject with an exam ahead.
                </p>
            </div>

            {progress.length === 0 ? (
                <p className="text-sm text-ink-secondary">
                    Add a subject to track your progress.{" "}
                    <Link
                        href="/manual-entry"
                        className="inline-flex min-h-11 items-center font-medium text-teal-deep underline underline-offset-4"
                    >
                        Go to subjects
                    </Link>
                </p>
            ) : (
                <ul className="flex flex-col gap-5">
                    {progress.map((p) => {
                        const total = p.doneMinutes + p.plannedMinutes;
                        return (
                            <li key={p.id} className="flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <ColorDot color={p.color} className="size-3.5" />
                                        <span className="truncate text-sm font-medium">{p.name}</span>
                                    </div>
                                    <span className="text-sm font-semibold tabular-nums">{p.percent}%</span>
                                </div>

                                <div
                                    role="progressbar"
                                    aria-label={`${p.name} progress`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={p.percent}
                                    className="h-2.5 overflow-hidden rounded-full bg-white/80 ring-1 ring-ink/10"
                                >
                                    <div
                                        className="h-full rounded-full"
                                        style={{ width: `${p.percent}%`, backgroundColor: subjectAccentColor(p.color) }}
                                    />
                                </div>

                                <p className="text-xs text-ink-secondary">
                                    {total === 0
                                        ? "No sessions planned yet"
                                        : `${formatDuration(p.doneMinutes)} of ${formatDuration(total)} done`}
                                    {p.missedCount > 0 && (
                                        <span className="font-semibold text-danger">
                      {" "}
                                            · {p.missedCount} missed
                    </span>
                                    )}
                                </p>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}