import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Props = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string;
    hint?: string;
};

export function Field({ label, error, hint, id, className, ...props }: Props) {
    const inputId = id ?? props.name;
    const describedBy = error
        ? `${inputId}-error`
        : hint
            ? `${inputId}-hint`
            : undefined;

    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={inputId} className="text-xs font-medium text-ink">
                {label}
            </label>
            <input
                id={inputId}
                className={cn(
                    "frosted-input h-9 px-3 text-sm shadow-xs transition-shadow focus:shadow-sm",
                    error && "border-danger bg-danger-soft/60",
                    className,
                )}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                {...props}
            />
            {error ? (
                <p id={`${inputId}-error`} role="alert" className="text-xs text-danger">
                    {error}
                </p>
            ) : hint ? (
                <p id={`${inputId}-hint`} className="text-xs text-ink-secondary">
                    {hint}
                </p>
            ) : null}
        </div>
    );
}