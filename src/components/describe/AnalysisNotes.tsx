import { Card } from "@/components/ui/Card";

export function AnalysisNotes({ assumptions, rawText }: { assumptions: string[]; rawText: string }) {
    return (
        <div className="flex flex-col gap-4">
            {assumptions.length > 0 && (
                <Card className="flex flex-col gap-3">
                    <div>
                        <h2 className="text-xl font-medium">What we assumed</h2>
                        <p className="text-sm text-ink-secondary">
                            Where your text was vague, we filled the gaps like this. Correct anything below.
                        </p>
                    </div>
                    <ul className="flex flex-col gap-1.5 text-sm">
                        {assumptions.map((assumption) => (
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
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Your original text</summary>
                <p className="whitespace-pre-wrap pb-4 text-sm text-ink-secondary">{rawText}</p>
            </details>
        </div>
    );
}