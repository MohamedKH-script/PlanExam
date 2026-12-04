import { requireUser } from "@/lib/auth/current-user";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Card } from "@/components/ui/Card";

export default async function DashboardPage() {
    const user = await requireUser();

    return (
        <main className="mx-auto flex max-w-xl flex-col gap-6 p-8">
            <Card className="flex flex-col gap-4">
                <h1 className="font-display text-2xl font-semibold">
                    Bonjour {user.firstName} 👋
                </h1>
                <p className="text-ink-secondary">{user.email}</p>
                <div>
                    <LogoutButton />
                </div>
            </Card>
        </main>
    );
}