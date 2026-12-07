import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/current-user";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Chip } from "@/components/ui/Chip";
import { Logo } from "@/components/ui/Logo";

export default async function AdminLayout({ children }: { children: ReactNode }) {
    // Not logged in: /login. A student: /dashboard.
    const admin = await requireAdmin();

    return (
        <div className="mx-auto max-w-7xl p-3 sm:p-6">
            <div className="shell flex flex-col gap-6 p-4 sm:p-8">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <Logo />
                        <Chip>Admin</Chip>
                    </div>
                    <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-secondary sm:inline">
              {admin.firstName} {admin.lastName}
            </span>
                        <LogoutButton />
                    </div>
                </header>
                <AdminNav />
                <main className="min-w-0">{children}</main>
            </div>
        </div>
    );
}