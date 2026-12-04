"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/api";

export function LogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function logout() {
        setLoading(true);
        await postJson("/api/logout");
        router.push("/login");
        router.refresh();
    }

    return (
        <Button type="button" variant="frosted" loading={loading} onClick={logout}>
            Se déconnecter
        </Button>
    );
}