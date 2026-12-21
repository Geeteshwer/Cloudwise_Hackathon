import type { Metadata } from "next";
import { WorkloadForm } from "@/components/estimator/WorkloadForm";

export const metadata: Metadata = {
  title: "Workload Estimator — CloudWise",
  description:
    "Configure your startup workload, select illustrative templates, edit the 24-hour traffic curve, and validate inputs.",
};

export default function EstimatorPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
          Phase 2 · Input & Validation Ready
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Workload Estimator
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Choose an illustrative template or enter custom parameters for your
          startup workload. Every hour of the 24-hour traffic curve feeds the
          chart, derived peak traffic, and validated payload that will power
          recommendations (Phase 3), cost comparison (Phase 4), and elastic
          scaling simulation (Phase 5).
        </p>
      </section>

      <WorkloadForm />
    </div>
  );
}
