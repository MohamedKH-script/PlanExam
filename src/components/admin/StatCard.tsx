import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

export function StatCard({
                             title,
                             value,
                             children,
                         }: {
    title: string;
    value: string | number;
    children?: ReactNode;
}) {
    return (
        <Card className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">{title}</h2>
            <p className="font-display text-4xl font-semibold tabular-nums">{value}</p>
            {children && <div className="flex flex-col gap-1 text-sm text-ink-secondary">{children}</div>}
        </Card>
    );
}