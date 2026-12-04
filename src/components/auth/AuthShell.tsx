import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";

type Props = {
    title: string;
    subtitle: string;
    children: ReactNode;
    footer: ReactNode;
};

export function AuthShell({ title, subtitle, children, footer }: Props) {
    return (
        <main className="flex min-h-dvh items-center justify-center p-4 sm:p-8">
            <div className="shell w-full max-w-md px-6 py-5 sm:px-10 sm:py-6">
                <div className="mb-8">
                    <Logo />
                </div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    {title}
                </h1>
                <p className="mt-2 text-ink-secondary">{subtitle}</p>
                <Card className="mt-8">{children}</Card>
                <p className="mt-6 text-center text-sm text-ink-secondary">{footer}</p>
            </div>
        </main>
    );
}