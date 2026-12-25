import type { Metadata } from "next";
import { CostsPageClient } from "@/components/costs/CostsPageClient";

export const metadata: Metadata = {
  title: "Cost Comparison — CloudWise",
  description:
    "Compare monthly costs across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise using the official ABES rate card.",
};

export default function CostsPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
          Phase 4 · Powered by POST /api/estimate
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Monthly Cloud Cost Comparison
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Compare all five infrastructure options side by side using the
          official ABES rate card (₹). Compute, storage, and outbound data
          transfer are computed on the backend serverless API and broken out
          separately.
        </p>
      </section>

      <CostsPageClient />
    </div>
  );
}
