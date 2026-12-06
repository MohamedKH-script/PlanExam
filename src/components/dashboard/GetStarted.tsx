import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { SetupStep } from "@/lib/dashboard";

export function GetStarted({ steps }: { steps: SetupStep[] }) {
    const nextKey = steps.find((step) => !step.done)?.key;

    return (
        <Card className="flex flex-col gap-4">
            <div>
                <h2 className="text-xl font-medium">Get started</h2>
                <p className="text-sm text-ink-secondary">
                    Three steps and your revision plan is ready.
                </p>
            </div>

            <ol className="flex flex-col gap-2">
                {steps.map((step, index) => (
                    <li key={step.key}>
                        <Link
                            href={step.href}
                            aria-label={`${step.label}${step.done ? " (done)" : ""}`}
                            className={cn(
                                "flex min-h-11 items-center gap-3 rounded-2xl border px-3.5 py-3 text-sm font-medium transition-colors",
                                step.done
                                    ? "border-white bg-white/50 text-ink-secondary"
                                    : step.key === nextKey
                                        ? "border-pill-black bg-pill-black text-white"
                                        : "border-white bg-white/70 hover:bg-white/90",
                            )}
                        >
              <span
                  aria-hidden="true"
                  className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                      step.done ? "border-teal-deep bg-teal-deep text-white" : "border-current",
                  )}
              >
                {step.done ? "✓" : index + 1}
              </span>
                            <span className={cn(step.done && "line-through")}>{step.label}</span>
                        </Link>
                    </li>
                ))}
            </ol>
        </Card>
    );
}