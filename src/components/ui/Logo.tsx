import Link from "next/link";

export function Logo() {
    return (
        <Link href="/" className="inline-flex items-center gap-3">
      <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-[14px] bg-pill-black text-sm font-semibold text-white"
      >
        PE
      </span>
            <span className="font-display text-xl font-semibold tracking-tight text-ink">
        PlanExam
      </span>
        </Link>
    );
}