"use client";

import { useId, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { postJson } from "@/lib/api";

const MAX_LENGTH = 2000;

// Relative dates on purpose: the example stays valid whenever it is used.
const EXAMPLE =
    "I have 3 exams: Maths next Friday (coefficient 4, the hardest), Statistics the Monday after, and Databases in two weeks. I'm free on weekday evenings and all weekend.";

const helpLink =
    "inline-flex min-h-11 items-center font-medium underline underline-offset-4";

export function DescribeForm() {
    const router = useRouter();
    const textId = useId();
    const hintId = useId();
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);
    const [fieldError, setFieldError] = useState<string | null>(null);
    const [problem, setProblem] = useState<string | null>(null);

    async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setFieldError(null);
        setProblem(null);

        const result = await postJson<{ analysis: { id: string } }>("/api/analyze", { text });

        if (result.ok) {
            // The loading state stays on while the next page opens.
            router.push(`/verification/${result.data.analysis.id}`);
            return;
        }

        setLoading(false);
        if (result.status === 401) {
            router.push("/login");
            return;
        }
        if (result.status === 400 && result.error.fields?.text?.[0]) {
            setFieldError(result.error.fields.text[0]);
            return;
        }
        setProblem(
            result.status === 0
                ? "Can't reach the server. Check your connection."
                : (result.error.error ?? "Something went wrong. Please try again."),
        );
    }

    return (
        <Card>
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor={textId} className="text-sm font-medium">
                        Your situation
                    </label>
                    <textarea
                        id={textId}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        readOnly={loading}
                        required
                        minLength={10}
                        maxLength={MAX_LENGTH}
                        rows={7}
                        placeholder="e.g. I have 4 exams, maths is the hardest, and I'm free in the evenings and on weekends…"
                        aria-invalid={fieldError ? true : undefined}
                        aria-describedby={hintId}
                        className="frosted-input min-h-40 resize-y"
                    />
                    <div className="flex justify-between gap-3 text-xs text-ink-secondary">
            <span id={hintId}>
              Mention your subjects, exam dates, how hard each one is, and when you are free.
            </span>
                        <span className="shrink-0 tabular-nums">
              {text.length}/{MAX_LENGTH}
            </span>
                    </div>
                    {fieldError && (
                        <p role="alert" className="text-sm text-danger">
                            {fieldError}
                        </p>
                    )}
                </div>

                {problem && (
                    <div role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                        <p>{problem}</p>
                        <Link href="/manual-entry" className={helpLink}>
                            Enter your data manually instead
                        </Link>
                    </div>
                )}

                {loading && (
                    <p role="status" className="text-sm text-ink-secondary">
                        Reading your description… this usually takes a few seconds.
                    </p>
                )}

                <div className="flex flex-wrap gap-2">
                    <Button type="submit" loading={loading}>
                        Analyze
                    </Button>
                    <Button
                        type="button"
                        variant="frosted"
                        disabled={loading}
                        onClick={() => {
                            setText(EXAMPLE);
                            setFieldError(null);
                        }}
                    >
                        Try an example
                    </Button>
                </div>
            </form>
        </Card>
    );
}