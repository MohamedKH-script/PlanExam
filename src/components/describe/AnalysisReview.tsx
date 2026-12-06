import { Card } from "@/components/ui/Card";
import { describeAvailability } from "@/lib/analysis/display";
import type { AnalysisResult } from "@/lib/analysis/schema";
import { difficultyLabel, formatExamDate } from "@/lib/subjects";

export function AnalysisReview({ result, rawText }: { result: AnalysisResult; rawText: string }) {
    const days = describeAvailability(result.availability);

    return (
        <div className="flex flex-col gap-6">
            <Card className="flex flex-col gap-4">
                <h2 className="text-xl font-medium">
                    Subjects{" "}
                    <span className="text-base font-normal text-ink-secondary">({result.subjects.length})</span>
                </h2>

                {result.subjects.length === 0 ? (
                    <p className="text-sm text-ink-secondary">No subjects were found in your description.</p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {result.subjects.map((subject) => (
                            <li
                                key={subject.name}
                                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-2xl border border-white bg-white/70 px-3.5 py-3"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">{subject.name}</p>
                                    <p className="text-xs text-ink-secondary">
                                        Coefficient {subject.coefficient} · Difficulty {subject.difficulty}/5 (
                                        {difficultyLabel(subject.difficulty)})
                                    </p>
                                </div>
                                {subject.examDate ? (
                                    <span className="shrink-0 rounded-full bg-chip px-3 py-1 text-xs font-semibold text-teal-deep">
                    {formatExamDate(subject.examDate)}
                  </span>
                                ) : (
                                    <span className="shrink-0 rounded-full bg-danger-soft px-3 py-1 text-xs font-semibold text-danger">
                    No exam date
                  </span>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            <Card className="flex flex-col gap-4">
                <h2 className="text-xl font-medium">Free hours</h2>
                {days.length === 0 ? (
                    <p className="text-sm text-ink-secondary">No free hours were found in your description.</p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {days.map((day) => (
                            <li key={day.day} className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                <span className="w-28 shrink-0 font-medium">{day.dayName}</span>
                                <span className="tabular-nums text-ink-secondary">{day.ranges.join(", ")}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            {result.assumptions.length > 0 && (
                <Card className="flex flex-col gap-3">
                    <div>
                        <h2 className="text-xl font-medium">What we assumed</h2>
                        <p className="text-sm text-ink-secondary">
                            Where your text was vague, we filled the gaps like this. You&apos;ll be able to correct it.
                        </p>
                    </div>
                    <ul className="flex flex-col gap-1.5 text-sm">
                        {result.assumptions.map((assumption) => (
                            <li key={assumption} className="flex gap-2">
                <span aria-hidden="true" className="text-ink-secondary">
                  •
                </span>
                                <span>{assumption}</span>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}

            <details className="rounded-2xl border border-white bg-white/50 px-4">
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">
                    Your original text
                </summary>
                <p className="whitespace-pre-wrap pb-4 text-sm text-ink-secondary">{rawText}</p>
            </details>
        </div>
    );
}