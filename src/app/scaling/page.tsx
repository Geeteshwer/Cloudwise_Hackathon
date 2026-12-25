import type { Metadata } from "next";
import { ScalingPageClient } from "@/components/scaling/ScalingPageClient";

export const metadata: Metadata = {
  title: "Elastic Scaling Simulator — CloudWise",
  description:
    "Compare Fixed Peak Provisioning against Elastic Scaling across a 24-hour traffic curve with a 1-hour scale-up delay.",
};

export default function ScalingPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
          Phase 5 · Powered by POST /api/scaling-simulation
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Elastic Scaling Simulator
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          <strong>Fixed provisioning</strong> keeps peak-sized servers running
          all 720 hours/month — avoiding scale-up lag but wasting idle capacity
          off-peak. <strong>Elastic provisioning</strong> adds and removes
          instances hourly to follow demand, saving money at the trade-off of a{" "}
          <strong>1-hour scale-up delay</strong> that can trigger SLA breaches
          during sudden spikes.
        </p>
      </section>

      <ScalingPageClient />
    </div>
  );
}
