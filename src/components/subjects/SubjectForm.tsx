"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { patchJson, postJson } from "@/lib/api";
import { SUBJECT_COLORS } from "@/lib/colors";
import type { SubjectDTO } from "@/lib/subjects";

type Props = {
    /** Pass a subject to edit it; leave out to add a new one. */
    subject?: SubjectDTO;
};

const LIST_PATH = "/manual-entry";

function messageFor(status: number): string {
    if (status === 0) return "Can't reach the server. Check your connection.";
    return "Something went wrong. Please try again in a moment.";
}

const choice =
    "transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-deep";

export function SubjectForm({ subject }: Props) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<
        Record<string, string[] | undefined>
    >({});

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const color = String(data.get("color") ?? "");

        setLoading(true);
        setFormError(null);
        setFieldErrors({});

        const payload = {
            name: String(data.get("name") ?? "").trim(),
            examDate: String(data.get("examDate") ?? ""),
            coefficient: Number(data.get("coefficient")),
            difficulty: Number(data.get("difficulty")),
            // No color selected ("Auto" when adding) sends nothing:
            // the server picks one, or keeps the current one when editing.
            color: color === "" ? undefined : color,
        };

        const result = subject
            ? await patchJson(`/api/subjects/${subject.id}`, payload)
            : await postJson("/api/subjects", payload);

        if (result.ok) {
            // Back to the list. The loading state stays on while the page changes.
            router.push(LIST_PATH);
            router.refresh();
            return;
        }

        setLoading(false);
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        if (result.status === 404) {
            // Deleted elsewhere in the meantime: the list shows the truth.
            router.replace(LIST_PATH);
            router.refresh();
            return;
        }
        if (result.status === 400 && result.error.fields) {
            setFieldErrors(result.error.fields);
            return;
        }
        setFormError(messageFor(result.status));
    }

    return (
        <Card>
            <form onSubmit={onSubmit} className="flex flex-col gap-5">
                {formError && (
                    <p
                        role="alert"
                        className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"
                    >
                        {formError}
                    </p>
                )}

                <Field
                    label="Name"
                    name="name"
                    required
                    maxLength={100}
                    placeholder="e.g. Mathematics"
                    defaultValue={subject?.name}
                    error={fieldErrors.name?.[0]}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                        label="Exam date"
                        name="examDate"
                        type="date"
                        required
                        defaultValue={subject?.examDate.slice(0, 10)}
                        error={fieldErrors.examDate?.[0]}
                    />
                    <Field
                        label="Coefficient"
                        name="coefficient"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={20}
                        step={1}
                        defaultValue={subject?.coefficient ?? 1}
                        required
                        error={fieldErrors.coefficient?.[0]}
                    />
                </div>

                <fieldset>
                    <legend className="mb-1.5 text-sm font-medium">Difficulty</legend>
                    <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((level) => (
                            <label key={level} className="relative flex-1">
                                <input
                                    type="radio"
                                    name="difficulty"
                                    value={level}
                                    defaultChecked={level === (subject?.difficulty ?? 3)}
                                    className="peer sr-only"
                                />
                                <span
                                    className={`${choice} flex h-11 items-center justify-center rounded-2xl border border-white bg-white/70 text-sm font-medium hover:bg-white/90 peer-checked:border-pill-black peer-checked:bg-pill-black peer-checked:text-white peer-checked:hover:bg-pill-black`}
                                >
                  {level}
                </span>
                            </label>
                        ))}
                    </div>
                    <p className="mt-1.5 text-xs text-ink-secondary">
                        1 = very easy, 5 = very hard
                    </p>
                    {fieldErrors.difficulty?.[0] && (
                        <p role="alert" className="mt-1 text-sm text-danger">
                            {fieldErrors.difficulty[0]}
                        </p>
                    )}
                </fieldset>

                <fieldset>
                    <legend className="mb-1.5 text-sm font-medium">Color</legend>
                    <div className="flex flex-wrap items-center gap-2">
                        {!subject && (
                            <label className="relative">
                                <input
                                    type="radio"
                                    name="color"
                                    value=""
                                    defaultChecked
                                    className="peer sr-only"
                                />
                                <span
                                    className={`${choice} flex h-10 items-center rounded-full border border-white bg-white/70 px-4 text-sm font-medium hover:bg-white/90 peer-checked:border-pill-black peer-checked:bg-pill-black peer-checked:text-white peer-checked:hover:bg-pill-black`}
                                >
                  Auto
                </span>
                            </label>
                        )}
                        {SUBJECT_COLORS.map((c) => (
                            <label key={c.bg} className="relative">
                                <input
                                    type="radio"
                                    name="color"
                                    value={c.bg}
                                    aria-label={`Color ${c.name}`}
                                    defaultChecked={subject?.color.toLowerCase() === c.bg.toLowerCase()}
                                    className="peer sr-only"
                                />
                                <span
                                    className={`${choice} block size-10 rounded-full border-2 peer-checked:ring-2 peer-checked:ring-teal-deep peer-checked:ring-offset-2`}
                                    style={{ backgroundColor: c.bg, borderColor: c.text }}
                                />
                            </label>
                        ))}
                    </div>
                    {fieldErrors.color?.[0] && (
                        <p role="alert" className="mt-1 text-sm text-danger">
                            {fieldErrors.color[0]}
                        </p>
                    )}
                </fieldset>

                <div className="mt-1 flex gap-2">
                    <ButtonLink href={LIST_PATH} variant="frosted">
                        Cancel
                    </ButtonLink>
                    <Button type="submit" loading={loading} className="flex-1">
                        {subject ? "Save changes" : "Add subject"}
                    </Button>
                </div>
            </form>
        </Card>
    );
}