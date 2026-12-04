import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { FeatureCards } from "@/components/landing/FeatureCards";
import { homePathFor } from "@/lib/routes";

export default async function HomePage() {
    // Logged-in students go straight to their dashboard.
    const user = await getCurrentUser();
    if (user) redirect(homePathFor(user.role));

    return (
        <main className="mx-auto max-w-6xl p-3 sm:p-6">
            <div className="shell flex flex-col gap-10 p-5 sm:p-10">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <Logo />

                    <nav
                        aria-label="Visitor navigation"
                        className="hidden rounded-full border border-white bg-white/60 p-1.5 backdrop-blur-md md:inline-flex"
                    >
                        <a
                            href="#how-it-works"
                            className="rounded-full px-[18px] py-2 text-sm font-medium text-ink hover:bg-white/70"
                        >
                            How it works
                        </a>
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <ButtonLink href="/login" variant="frosted">
                            Log in
                        </ButtonLink>
                        <ButtonLink href="/signup">Sign up</ButtonLink>
                    </div>
                </header>

                <section className="mx-auto flex max-w-3xl flex-col items-center gap-5 py-4 text-center sm:py-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/75 bg-chip px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-teal-deep">
            <span className="size-2 rounded-full border border-ink/20 bg-lime" />
            Free for students
          </span>

                    <h1 className="font-display text-[2rem] font-semibold leading-[1.15] tracking-tight sm:text-[2.6rem]">
                        Turn your exams into a revision plan in 10 seconds.
                    </h1>

                    <p className="max-w-xl text-base leading-relaxed text-ink-secondary">
                        Add your subjects, coefficients and availability. PlanExam spreads
                        your revision and balances your week automatically.
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                        <ButtonLink href="/signup" className="px-7 py-3.5 text-[15px]">
                            Create my plan →
                        </ButtonLink>
                        <ButtonLink href="/login" variant="frosted" className="px-6 py-3.5 text-[15px]">
                            I already have an account
                        </ButtonLink>
                    </div>
                </section>

                <FeatureCards />
            </div>
        </main>
    );
}