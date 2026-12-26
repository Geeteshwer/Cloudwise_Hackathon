import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";
import { WorkloadForm } from "@/components/estimator/WorkloadForm";

export const metadata: Metadata = {
  title: "Workload Estimator",
  description:
    "Configure your cloud workload, choose realistic templates, edit the 24-hour traffic curve, and validate inputs.",
};

export default function EstimatorPage() {
  return (
    <div className="space-y-6">
      <section className="cw-hero-surface rounded-2xl p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Configuration Console
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Workload Estimator
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Choose an illustrative template or enter custom specifications for
          your workload. Every hour of the 24-hour traffic curve updates the
          live chart, derived peak request rate, architecture recommendations,
          cost analysis, and elastic scaling simulation.
        </p>
      </section>

      <WorkloadForm />
    </div>
  );
}
