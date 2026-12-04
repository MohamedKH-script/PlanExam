import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Chip({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-chip px-3.5 py-1.5 text-[13px] font-medium text-teal-deep",
                className,
            )}
            {...props}
        />
    );
}