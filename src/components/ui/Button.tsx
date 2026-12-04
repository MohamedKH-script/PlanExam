import type { ButtonHTMLAttributes } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "primary" | "frosted" | "accent" | "danger";

const base =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium " +
    "transition-[opacity,background-color,transform] duration-150 " +
    "disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

const variants: Record<Variant, string> = {
    primary: "bg-pill-black text-white border border-pill-black hover:opacity-90",
    frosted: "bg-white/70 text-ink border border-white hover:bg-white/90",
    accent: "bg-lime text-ink border border-lime hover:opacity-90",
    danger: "bg-danger text-white border border-danger hover:opacity-90",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    loading?: boolean;
};

export function Button({
                           variant = "primary",
                           loading,
                           className,
                           children,
                           disabled,
                           type = "button", // never submits a form by accident; pass type="submit" explicitly
                           ...props
                       }: Props) {
    return (
        <button
            type={type}
            className={cn(base, variants[variant], className)}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...props}
        >
            {loading ? "Loading…" : children}
        </button>
    );
}

export function ButtonLink({
                               variant = "primary",
                               className,
                               ...props
                           }: React.ComponentProps<typeof Link> & { variant?: Variant }) {
    return <Link className={cn(base, variants[variant], className)} {...props} />;
}