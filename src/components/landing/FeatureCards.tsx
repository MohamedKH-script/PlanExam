import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";

const SPLIT = [
    { label: "Maths", percent: 32, bar: "bg-teal-deep" },
    { label: "Stats", percent: 26, bar: "bg-lime" },
    { label: "Econ", percent: 24, bar: "bg-pill-black" },
    { label: "Law", percent: 18, bar: "bg-slate-dot" },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
    return (
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
      {children}
    </span>
    );
}

export function FeatureCards() {
    return (
        <div id="how-it-works" className="grid scroll-mt-8 gap-6 md:grid-cols-3">
            <Card className="flex flex-col justify-between gap-5">
                <div>
                    <Eyebrow>01 · Your subjects</Eyebrow>
                    <h2 className="mt-3 text-xl font-medium">Tell us what matters</h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        No endless forms: add your subjects, their coefficient, their
                        difficulty and the date of each exam.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Chip>Maths · Coef. 4</Chip>
                    <Chip>Evenings 6–9pm</Chip>
                    <Chip>Sat &amp; Sun</Chip>
                </div>
            </Card>

            <Card className="flex flex-col justify-between gap-5">
                <div>
                    <Eyebrow>02 · Automatic split</Eyebrow>
                    <h2 className="mt-3 text-xl font-medium">
                        High coefficients come first
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        Study time adapts to the difficulty and the deadline of each
                        subject.
                    </p>
                </div>
                <div className="flex flex-col gap-2.5">
                    <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-full bg-white/60">
                        {SPLIT.map((s) => (
                            <span
                                key={s.label}
                                className={`rounded-full ${s.bar}`}
                                style={{ width: `${s.percent}%` }}
                            />
                        ))}
                    </div>
                    <ul className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs font-medium">
                        {SPLIT.map((s) => (
                            <li key={s.label} className="inline-flex items-center gap-1.5">
                <span
                    className={`size-2 rounded-full border border-ink/15 ${s.bar}`}
                />
                                {s.label} {s.percent}%
                            </li>
                        ))}
                    </ul>
                </div>
            </Card>

            <Card className="flex flex-col justify-between gap-5">
                <div>
                    <Eyebrow>03 · Weekly follow-up</Eyebrow>
                    <h2 className="mt-3 text-xl font-medium">Smart catch-up</h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        A missed session is automatically moved to your next free slot,
                        without overloading your week.
                    </p>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white bg-white/70 px-3.5 py-2.5">
          <span className="rounded-full border border-dashed border-teal-deep bg-event px-2.5 py-1 text-xs font-semibold text-teal-deep">
            Missed · Wed 6pm
          </span>
                    <span aria-hidden="true" className="text-sm font-semibold text-ink-secondary">
            →
          </span>
                    <span className="rounded-full bg-event px-2.5 py-1 text-xs font-semibold text-teal-deep">
            Planned · Sat 10am
          </span>
                </div>
            </Card>
        </div>
    );
}