"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS = [
    { href: "/admin/users", label: "Users" },
    { href: "/admin/statistics", label: "Statistics" },
];

export function AdminNav() {
    const pathname = usePathname();

    return (
        <nav aria-label="Admin" className="flex gap-1.5">
            {LINKS.map((link) => {
                const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                    <Link
                        key={link.href}
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                            "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium",
                            active ? "bg-pill-black text-white" : "text-ink hover:bg-white/80",
                        )}
                    >
                        {link.label}
                    </Link>
                );
            })}
        </nav>
    );
}