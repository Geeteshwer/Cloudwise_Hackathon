import type { Metadata } from "next";
import { ComparePageClient } from "@/components/compare/ComparePageClient";

export const metadata: Metadata = {
  title: "Compare Scenarios — CloudWise",
  description:
    "Compare 2 to 4 saved scenarios side by side across workloads, recommendations, ABES rate-card costs, elastic scaling, and SLA metrics.",
};

export default function ComparePage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
          Phase 7 · Decision Dashboard & PDF Export
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Scenario Comparison & Decision Dashboard
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Pick 2 to 4 saved scenarios from Neon PostgreSQL to compare workload
          profiles, cloud recommendations, Phase 4 monthly costs, Phase 5
          elastic scaling results, SLA reliability, and export a formatted PDF
          report.
        </p>
      </section>

      <ComparePageClient />
    </div>
  );
}
