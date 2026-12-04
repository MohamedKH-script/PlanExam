import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth/current-user";
import { AppHeader } from "@/components/app/AppHeader";
import { Sidebar } from "@/components/app/Sidebar";

export default async function AppLayout({ children }: { children: ReactNode }) {
    // Redirects to /login when nobody is logged in.
    const user = await requireUser();

    return (
        <div className="mx-auto max-w-7xl p-3 sm:p-6">
            <div className="shell flex flex-col gap-6 p-4 sm:p-8">
                <AppHeader user={user} />
                <div className="flex flex-col gap-6 md:flex-row">
                    <Sidebar />
                    <main className="min-w-0 flex-1 pb-24 md:pb-0">{children}</main>
                </div>
            </div>
        </div>
    );
}