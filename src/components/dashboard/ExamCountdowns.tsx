import Link from "next/link";
import { ColorDot } from "@/components/subjects/ColorDot";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { UpcomingExam } from "@/lib/dashboard";
import { countdownLabel, formatExamDate } from "@/lib/subjects";

const URGENT_DAYS = 3;

export function ExamCountdowns({ exams }: { exams: UpcomingExam[] }) {
    return (
        <Card className="flex flex-col gap-4">
            <h2 className="text-xl font-medium">Upcoming exams</h2>

            {exams.length === 0 ? (
                <p className="text-sm text-ink-secondary">
                    No upcoming exams.{" "}
                    <Link
                        href="/manual-entry"
                        className="inline-flex min-h-11 items-center font-medium text-teal-deep underline underline-offset-4"
                    >
                        Add a subject
                    </Link>
                </p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {exams.map((exam) => (
                        <li
                            key={exam.id}
                            className="flex items-center gap-3 rounded-2xl border border-white bg-white/70 px-3.5 py-3"
                        >
                            <ColorDot color={exam.color} className="size-3.5" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{exam.name}</p>
                                <p className="text-xs text-ink-secondary">{formatExamDate(exam.examDate)}</p>
                            </div>
                            <span
                                className={cn(
                                    "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                                    exam.days <= URGENT_DAYS ? "bg-danger-soft text-danger" : "bg-chip text-teal-deep",
                                )}
                            >
                {countdownLabel(exam.days)}
              </span>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}