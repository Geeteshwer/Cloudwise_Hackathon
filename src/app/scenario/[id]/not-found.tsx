import Link from "next/link";
import { ArrowLeft, Bookmark, FileQuestion } from "lucide-react";

export default function ScenarioNotFound() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger">
        <FileQuestion className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-xl font-semibold text-foreground">
        Scenario not found
      </h2>
      <p className="mt-2 text-sm text-muted">
        This shareable scenario link may be invalid, mistyped, or deleted from
        the database.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          Browse Saved Scenarios
        </Link>
        <Link
          href="/estimator"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-subtle"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Open Estimator
        </Link>
      </div>
    </section>
  );
}
