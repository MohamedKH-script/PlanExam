import type { ReactNode } from "react";

export type NavItem = {
    href: string;
    label: string;
    icon: ReactNode;
    // false = page not built yet, shown as disabled
    ready: boolean;
};

function Icon({ children }: { children: ReactNode }) {
    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
        >
            {children}
        </svg>
    );
}

export const NAV_ITEMS: NavItem[] = [
    {
        href: "/dashboard",
        label: "Dashboard",
        ready: true,
        icon: (
            <Icon>
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </Icon>
        ),
    },
    {
        href: "/planning",
        label: "Planning",
        ready: false,
        icon: (
            <Icon>
                <rect x="3" y="4.5" width="18" height="16" rx="3" />
                <path d="M8 3v3M16 3v3M3 10h18" />
            </Icon>
        ),
    },
    {
        href: "/verification",
        label: "Verification",
        ready: false,
        icon: (
            <Icon>
                <circle cx="12" cy="12" r="9" />
                <path d="m8.5 12.5 2.5 2.5 4.5-5" />
            </Icon>
        ),
    },
    {
        href: "/manual-entry",
        label: "Manual entry",
        ready: true,
        icon: (
            <Icon>
                <path d="M4 20h4L19 9l-4-4L4 16v4z" />
                <path d="m13.5 6.5 4 4" />
            </Icon>
        ),
    },
    {
        href: "/availability",
        label: "Availability",
        ready: true,
        icon: (
            <Icon>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </Icon>
        ),
    },
    {
        href: "/profile",
        label: "Profile",
        ready: false,
        icon: (
            <Icon>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
            </Icon>
        ),
    },
];