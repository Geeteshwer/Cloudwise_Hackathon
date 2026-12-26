import type { Metadata } from "next";
import { Activity } from "lucide-react";
import { ScalingPageClient } from "@/components/scaling/ScalingPageClient";

export const metadata: Metadata = {
  title: "Scaling Simulator",
  description:
    "Compare Fixed Peak Provisioning against Elastic Scaling across a 24-hour traffic curve with a 1-hour scale-up delay.",
};

export default function ScalingPage() {
  return (
    <div className="space-y-6">
      <section className="cw-hero-surface rounded-2xl p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan/35 bg-cyan-soft px-3 py-1 text-xs font-semibold text-cyan">
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          Observability Simulator
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Elastic Scaling Simulator
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          <strong>Fixed provisioning</strong> keeps peak-sized servers running
          all 720 hours/month — avoiding scale-up lag while wasting idle
          capacity off-peak. <strong>Elastic provisioning</strong> adds and
          removes instances hourly to follow demand, trading lower compute cost
          against a <strong>1-hour scale-up delay</strong> during sudden spikes.
        </p>
      </section>

      <ScalingPageClient />
    </div>
  );
}
