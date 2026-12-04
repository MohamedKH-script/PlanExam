"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { NAV_ITEMS } from "./nav";

const item =
    "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium md:rounded-2xl";

export function Sidebar() {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Main"
            className="fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-full border border-white bg-white/75 p-1.5 shadow-card backdrop-blur-md md:static md:inset-auto md:w-52 md:flex-col md:justify-start md:gap-1 md:self-start md:rounded-card md:p-3"
        >
            {NAV_ITEMS.map((nav) => {
                const active =
                    pathname === nav.href || pathname.startsWith(`${nav.href}/`);

                if (!nav.ready) {
                    return (
                        <span
                            key={nav.href}
                            aria-disabled="true"
                            title="Coming soon"
                            className={cn(item, "cursor-not-allowed text-ink-secondary/60")}
                        >
              {nav.icon}
                            <span className="sr-only md:not-sr-only">{nav.label}</span>
              <span className="ml-auto hidden rounded-full bg-chip px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-deep md:inline">
                Soon
              </span>
            </span>
                    );
                }

                return (
                    <Link
                        key={nav.href}
                        href={nav.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                            item,
                            active
                                ? "bg-pill-black text-white"
                                : "text-ink hover:bg-white/80",
                        )}
                    >
                        {nav.icon}
                        <span className="sr-only md:not-sr-only">{nav.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}