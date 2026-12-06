import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { getProfile } from "@/lib/services/profile.service";
import { Card } from "@/components/ui/Card";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { PasswordForm } from "@/components/profile/PasswordForm";

export const metadata: Metadata = { title: "Profile — PlanExam" };

export default async function ProfilePage() {
    const user = await requireUser();
    const profile = await getProfile(user.id);
    // The account disappeared after the session was checked: start over from the login page.
    if (!profile) redirect("/login");

    return (
        <div className="flex max-w-xl flex-col gap-6">
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Profile
                </h1>
                <p className="mt-2 text-ink-secondary">
                    Keep your details up to date and change your password.
                </p>
            </div>

            <section aria-labelledby="details-heading">
                <Card className="flex flex-col gap-5">
                    <h2 id="details-heading" className="text-xl font-medium">
                        Your details
                    </h2>
                    <ProfileForm profile={profile} />
                </Card>
            </section>

            <section aria-labelledby="password-heading">
                <Card className="flex flex-col gap-5">
                    <h2 id="password-heading" className="text-xl font-medium">
                        Password
                    </h2>
                    <PasswordForm />
                </Card>
            </section>
        </div>
    );
}
