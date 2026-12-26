import type { Metadata } from "next";
import { IndianRupee } from "lucide-react";
import { CostsPageClient } from "@/components/costs/CostsPageClient";

export const metadata: Metadata = {
  title: "Cost Analysis",
  description:
    "Compare monthly costs across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise using the CloudWise simulation rate card.",
};

export default function CostsPage() {
  return (
    <div className="space-y-6">
      <section className="cw-hero-surface rounded-2xl p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-success/35 bg-success-soft px-3 py-1 text-xs font-semibold text-success">
          <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
          Cost Analysis Engine
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Monthly Cloud Cost Analysis
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Compare all five infrastructure pricing models side by side using the
          centralized simulation rate card (₹). Compute, storage, and outbound
          data transfer are evaluated server-side and broken out separately.
        </p>
      </section>

      <CostsPageClient />
    </div>
  );
}
