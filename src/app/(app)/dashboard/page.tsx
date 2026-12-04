import { requireUser } from "@/lib/auth/current-user";
import { Card } from "@/components/ui/Card";

export default async function DashboardPage() {
    const user = await requireUser();

    return (
        <Card className="flex flex-col gap-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
        Dashboard
      </span>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
                Hello {user.firstName} 👋
            </h1>
            <p className="max-w-lg text-ink-secondary">
                Your revision overview will appear here once you&apos;ve added your
                subjects and availability.
            </p>
        </Card>
    );
}