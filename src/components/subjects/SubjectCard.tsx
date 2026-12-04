"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { deleteJson } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
    countdownLabel,
    daysUntil,
    difficultyLabel,
    formatExamDate,
    type SubjectDTO,
} from "@/lib/subjects";

function DifficultyDots({ level }: { level: number }) {
    return (
        <span
            role="img"
            aria-label={`Difficulty ${level} out of 5`}
            className="flex items-center gap-1"
        >
      {Array.from({ length: 5 }, (_, i) => (
          <span
              key={i}
              className={cn(
                  "size-2 rounded-full",
                  i < level ? "bg-teal-deep" : "bg-slate-dot/40",
              )}
          />
      ))}
    </span>
    );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                {label}
            </dt>
            <dd className="mt-1.5 text-sm font-medium">{children}</dd>
        </div>
    );
}

export function SubjectCard({ subject, now }: { subject: SubjectDTO; now: string }) {
    const router = useRouter();
    const [confirming, setConfirming] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const days = daysUntil(subject.examDate, new Date(now));

    async function remove() {
        setLoading(true);
        setError(null);
        const result = await deleteJson(`/api/subjects/${subject.id}`);

        // 404 means it is already gone: refreshing shows the truth either way.
        if (result.ok || result.status === 404) {
            router.refresh();
            return;
        }
        setLoading(false);
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        setError("Couldn't delete this subject. Please try again.");
    }

    return (
        <Card className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
          <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full border border-ink/15"
              style={{ backgroundColor: subject.color }}
          />
                    <h3 className="truncate text-lg font-medium">{subject.name}</h3>
                </div>
                <Chip className="shrink-0">{countdownLabel(days)}</Chip>
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label="Exam">{formatExamDate(subject.examDate)}</Stat>
                <Stat label="Coefficient">{subject.coefficient}</Stat>
                <Stat label="Difficulty">
          <span className="flex flex-col gap-1.5">
            <DifficultyDots level={subject.difficulty} />
            <span className="text-xs font-normal text-ink-secondary">
              {difficultyLabel(subject.difficulty)}
            </span>
          </span>
                </Stat>
            </dl>

            {confirming ? (
                <div
                    role="group"
                    aria-label={`Confirm deletion of ${subject.name}`}
                    className="flex flex-col gap-3 rounded-2xl bg-danger-soft p-4"
                >
                    <p className="text-sm text-danger">
                        Delete “{subject.name}”? Its planned sessions will be deleted too.
                        This can&apos;t be undone.
                    </p>
                    {error && (
                        <p role="alert" className="text-sm font-medium text-danger">
                            {error}
                        </p>
                    )}
                    <div className="flex gap-2">
                        <Button
                            variant="frosted"
                            autoFocus
                            disabled={loading}
                            onClick={() => {
                                setError(null);
                                setConfirming(false);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button variant="danger" loading={loading} onClick={remove}>
                            Delete
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="flex justify-end gap-2">
                    <ButtonLink
                        href={`/manual-entry/${subject.id}/edit`}
                        variant="frosted"
                        aria-label={`Edit ${subject.name}`}
                    >
                        Edit
                    </ButtonLink>
                    <Button
                        variant="frosted"
                        aria-label={`Delete ${subject.name}`}
                        onClick={() => setConfirming(true)}
                    >
                        Delete
                    </Button>
                </div>
            )}
        </Card>
    );
}