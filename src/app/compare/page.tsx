import type { Metadata } from "next";
import { GitCompare } from "lucide-react";
import { ComparePageClient } from "@/components/compare/ComparePageClient";

export const metadata: Metadata = {
  title: "Compare Scenarios",
  description:
    "Compare 2 to 4 saved scenarios side by side across workloads, recommendations, monthly costs, elastic scaling, and SLA metrics.",
};

export default function ComparePage() {
  return (
    <div className="space-y-6">
      <section className="cw-hero-surface rounded-2xl p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-highlight/35 bg-highlight-soft px-3 py-1 text-xs font-semibold text-highlight">
          <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
          Decision Intelligence
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Scenario Comparison & Decision Dashboard
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Select 2 to 4 saved scenarios to benchmark workload profiles,
          recommended architectures, monthly infrastructure costs, elastic
          scaling savings, and SLA reliability — then export a formatted PDF
          report.
        </p>
      </section>

      <ComparePageClient />
    </div>
  );
}
