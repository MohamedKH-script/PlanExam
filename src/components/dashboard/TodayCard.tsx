import Link from "next/link";
import { ColorDot } from "@/components/subjects/ColorDot";
import { Card } from "@/components/ui/Card";
import {
    formatDayHeading,
    formatDuration,
    formatTimeRange,
    sessionMinutes,
} from "@/lib/calendar";
import type { SessionDTO } from "@/lib/plan";

const link =
    "inline-flex min-h-11 items-center text-sm font-medium text-teal-deep underline underline-offset-4";

function StatusLabel({ status }: { status: SessionDTO["status"] }) {
    if (status === "DONE") return <span className="text-xs font-semibold text-teal-deep">✓ Done</span>;
    if (status === "MISSED") return <span className="text-xs font-semibold text-danger">Missed</span>;
    return null;
}

function SessionRow({ session, showDay = false }: { session: SessionDTO; showDay?: boolean }) {
    return (
        <li className="flex items-center gap-3 rounded-2xl border border-white bg-white/70 px-3.5 py-3">
            <ColorDot color={session.color} className="size-3.5" />
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{session.subjectName}</p>
                <p className="text-xs tabular-nums text-ink-secondary">
                    {showDay && `${formatDayHeading(session.start.slice(0, 10))} · `}
                    {formatTimeRange(session.start, session.end)} · {formatDuration(sessionMinutes(session))}
                </p>
            </div>
            <StatusLabel status={session.status} />
        </li>
    );
}

type Props = {
    today: string; // "YYYY-MM-DD", UTC
    todays: SessionDTO[];
    next: SessionDTO | null;
    hasPlan: boolean;
};

export function TodayCard({ today, todays, next, hasPlan }: Props) {
    return (
        <Card className="flex flex-col gap-4">
            <div>
                <h2 className="text-xl font-medium">Today</h2>
                <p className="text-sm text-ink-secondary">{formatDayHeading(today)}</p>
            </div>

            {!hasPlan ? (
                <p className="text-sm text-ink-secondary">
                    Generate your plan to see your sessions here.{" "}
                    <Link href="/planning" className={link}>
                        Go to planning
                    </Link>
                </p>
            ) : todays.length > 0 ? (
                <>
                    <ul className="flex flex-col gap-2">
                        {todays.map((session) => (
                            <SessionRow key={session.id} session={session} />
                        ))}
                    </ul>
                    <Link href="/planning" className={link}>
                        Open planning
                    </Link>
                </>
            ) : (
                <>
                    <p className="text-sm text-ink-secondary">Nothing planned today.</p>
                    {next ? (
                        <div className="flex flex-col gap-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                                Next session
                            </p>
                            <ul>
                                <SessionRow session={next} showDay />
                            </ul>
                        </div>
                    ) : (
                        <p className="text-sm text-ink-secondary">
                            No upcoming sessions. Update your plan if your exams or availability changed.{" "}
                            <Link href="/planning" className={link}>
                                Go to planning
                            </Link>
                        </p>
                    )}
                </>
            )}
        </Card>
    );
}