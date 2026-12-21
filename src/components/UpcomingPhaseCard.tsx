import Link from "next/link";
import { ArrowLeft, CalendarClock } from "lucide-react";

interface UpcomingPhaseCardProps {
  phase: number;
  title: string;
  description: string;
  deliverables: readonly string[];
}

export function UpcomingPhaseCard({
  phase,
  title,
  description,
  deliverables,
}: UpcomingPhaseCardProps) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-muted">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        Scheduled for Phase {phase}
      </div>

      <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>

      <div className="mt-6 rounded-lg border border-border bg-surface-subtle p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          What will be built here
        </p>
        <ul className="mt-3 space-y-2 text-sm text-foreground">
          {deliverables.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <Link
          href="/about"
          className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          View Project Plan
        </Link>
      </div>
    </div>
  );
}
