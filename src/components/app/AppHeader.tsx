import Link from "next/link";
import type { CurrentUser } from "@/lib/auth/current-user";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Logo } from "@/components/ui/Logo";

export function AppHeader({ user }: { user: CurrentUser }) {
    const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();

    return (
        <header className="flex items-center justify-between gap-4">
            <Logo />
            <div className="flex items-center gap-3">
                <Link
                    href="/profile"
                    aria-label="Open your profile"
                    className="flex items-center gap-3 rounded-full"
                >
                    <div className="hidden text-right sm:block">
                        <p className="text-sm font-medium">
                            {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-ink-secondary">{user.email}</p>
                    </div>
                    <span
                        aria-hidden="true"
                        className="flex size-10 items-center justify-center rounded-full bg-chip text-sm font-semibold text-teal-deep"
                    >
                        {initials}
                    </span>
                </Link>
                <LogoutButton />
            </div>
        </header>
    );
}
