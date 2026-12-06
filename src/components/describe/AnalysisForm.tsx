"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AvailabilityPicker } from "@/components/availability/AvailabilityPicker";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { postJson } from "@/lib/api";
import type { AnalyzedSlot, AnalyzedSubject } from "@/lib/analysis/schema";
import { cellsToSlots, slotsToCells } from "@/lib/availability";
import { difficultyLabel } from "@/lib/subjects";

type Row = { key: number; name: string; coefficient: string; difficulty: number; examDate: string };
type Stage = "idle" | "saving" | "planning";

type Props = {
    analysisId: string;
    initialSubjects: AnalyzedSubject[];
    initialSlots: AnalyzedSlot[];
    /** Names of the subjects the student already has, to say which rows update them. */
    existingNames: string[];
    /** "YYYY-MM-DD", UTC */
    today: string;
};

const toRow = (subject: AnalyzedSubject, key: number): Row => ({
    key,
    name: subject.name,
    coefficient: String(subject.coefficient),
    difficulty: subject.difficulty,
    examDate: subject.examDate ?? "",
});

export function AnalysisForm({ analysisId, initialSubjects, initialSlots, existingNames, today }: Props) {
    const router = useRouter();
    const uid = useId();
    const nextKey = useRef(initialSubjects.length);
    const [rows, setRows] = useState<Row[]>(() => initialSubjects.map(toRow));
    const [cells, setCells] = useState<Set<string>>(() => slotsToCells(initialSlots));
    const [stage, setStage] = useState<Stage>("idle");
    const [problem, setProblem] = useState<string | null>(null);

    const existing = new Set(existingNames.map((name) => name.toLowerCase()));
    const busy = stage !== "idle";

    function patchRow(key: number, patch: Partial<Row>) {
        setRows((previous) => previous.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    }

    function addRow() {
        const key = nextKey.current++;
        setRows((previous) => [...previous, { key, name: "", coefficient: "1", difficulty: 3, examDate: "" }]);
    }

    function removeRow(key: number) {
        setRows((previous) => previous.filter((row) => row.key !== key));
    }

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setProblem(null);

        const names = rows.map((row) => row.name.trim().toLowerCase());
        if (new Set(names).size !== names.length) {
            setProblem("Two subjects have the same name. Rename or remove one.");
            return;
        }
        if (rows.length === 0 && cells.size === 0) {
            setProblem("Add at least one subject or select some free hours.");
            return;
        }

        setStage("saving");
        const result = await postJson(`/api/analyze/${analysisId}/confirm`, {
            subjects: rows.map((row) => ({
                name: row.name.trim(),
                coefficient: Number(row.coefficient),
                difficulty: row.difficulty,
                examDate: row.examDate,
            })),
            availability: cellsToSlots(cells),
        });

        if (!result.ok) {
            setStage("idle");
            if (result.status === 401) {
                router.push("/login");
                return;
            }
            if (result.status === 404) {
                setProblem("This analysis no longer exists. Describe your situation again.");
                return;
            }
            if (result.status === 400 && result.error.fields) {
                const messages = [
                    ...new Set([...(result.error.fields.subjects ?? []), ...(result.error.fields.availability ?? [])]),
                ];
                setProblem(messages.length > 0 ? messages.join(". ") : "Some values are not valid. Check them and try again.");
                return;
            }
            setProblem(
                result.status === 0
                    ? "Can't reach the server. Check your connection."
                    : "Something went wrong. Please try again.",
            );
            return;
        }

        // Best effort: the planning page shows the plan, or explains why there is none yet.
        setStage("planning");
        await postJson("/api/plans/generate");
        router.push("/planning");
        router.refresh();
    }

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
            <Card className="flex flex-col gap-4">
                <h2 className="text-xl font-medium">
                    Subjects{" "}
                    <span className="text-base font-normal text-ink-secondary">({rows.length})</span>
                </h2>

                {rows.length === 0 && (
                    <p className="text-sm text-ink-secondary">
                        No subjects were found. Add them below, or leave this empty to only save your free hours.
                    </p>
                )}

                <ul className="flex flex-col gap-3">
                    {rows.map((row) => {
                        const id = `${uid}-${row.key}`;
                        const updates = existing.has(row.name.trim().toLowerCase());
                        return (
                            <li
                                key={row.key}
                                className="flex flex-col gap-3 rounded-2xl border border-white bg-white/70 p-3.5"
                            >
                                <div className="flex items-center justify-between gap-2">
                  <span
                      className={
                          updates
                              ? "rounded-full bg-event px-3 py-1 text-xs font-semibold text-teal-deep"
                              : "rounded-full bg-chip px-3 py-1 text-xs font-semibold text-teal-deep"
                      }
                  >
                    {updates ? "Updates your existing subject" : "New subject"}
                  </span>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => removeRow(row.key)}
                                        aria-label={`Remove ${row.name.trim() || "this subject"}`}
                                        className="min-h-11 rounded-full px-3 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-50"
                                    >
                                        Remove
                                    </button>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <Field
                                        id={`${id}-name`}
                                        label="Name"
                                        value={row.name}
                                        onChange={(event) => patchRow(row.key, { name: event.target.value })}
                                        required
                                        maxLength={100}
                                        readOnly={busy}
                                    />
                                    <Field
                                        id={`${id}-date`}
                                        label="Exam date"
                                        type="date"
                                        value={row.examDate}
                                        onChange={(event) => patchRow(row.key, { examDate: event.target.value })}
                                        required
                                        readOnly={busy}
                                        error={
                                            row.examDate && row.examDate < today
                                                ? "This date has passed, so no sessions will be planned."
                                                : undefined
                                        }
                                    />
                                    <Field
                                        id={`${id}-coef`}
                                        label="Coefficient"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={20}
                                        step={1}
                                        value={row.coefficient}
                                        onChange={(event) => patchRow(row.key, { coefficient: event.target.value })}
                                        required
                                        readOnly={busy}
                                    />
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor={`${id}-difficulty`} className="text-sm font-medium">
                                            Difficulty
                                        </label>
                                        <select
                                            id={`${id}-difficulty`}
                                            value={row.difficulty}
                                            onChange={(event) => patchRow(row.key, { difficulty: Number(event.target.value) })}
                                            disabled={busy}
                                            className="frosted-input"
                                        >
                                            {[1, 2, 3, 4, 5].map((level) => (
                                                <option key={level} value={level}>
                                                    {level} · {difficultyLabel(level)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                <div>
                    <Button type="button" variant="frosted" disabled={busy} onClick={addRow}>
                        + Add a subject
                    </Button>
                </div>
            </Card>

            <section className="flex flex-col gap-3" aria-labelledby={`${uid}-hours`}>
                <div>
                    <h2 id={`${uid}-hours`} className="text-xl font-medium">
                        Free hours
                    </h2>
                    <p className="text-sm text-ink-secondary">
                        Tap the hours you can study each week. If you leave this empty, your current availability stays as it is.
                    </p>
                </div>
                <AvailabilityPicker cells={cells} onChangeAction={setCells} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-ink-secondary">
                        {cells.size} {cells.size === 1 ? "hour" : "hours"} selected per week
                    </p>
                    <Button
                        type="button"
                        variant="frosted"
                        disabled={busy || cells.size === 0}
                        onClick={() => setCells(new Set())}
                    >
                        Clear all
                    </Button>
                </div>
            </section>

            {problem && (
                <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                    {problem}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={busy}>
                    {stage === "saving"
                        ? "Saving…"
                        : stage === "planning"
                            ? "Building your plan…"
                            : "Confirm and build my plan"}
                </Button>
                <Link
                    href="/describe"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-teal-deep underline underline-offset-4"
                >
                    Start over
                </Link>
            </div>
        </form>
    );
}