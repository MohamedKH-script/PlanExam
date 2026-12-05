import { cn } from "@/lib/cn";
import { subjectAccentColor } from "@/lib/colors";

export function ColorDot({ color, className }: { color: string; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn("inline-block shrink-0 rounded-full border", className)}
            style={{ backgroundColor: color, borderColor: subjectAccentColor(color) }}
        />
    );
}