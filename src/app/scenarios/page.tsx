import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { ScenarioListClient } from "@/components/scenarios/ScenarioListClient";

export const metadata: Metadata = {
  title: "Saved Scenarios",
  description:
    "Browse, open, share, filter, and manage cloud workload scenarios stored in Neon PostgreSQL.",
};

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <section className="cw-hero-surface rounded-2xl p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          Persistent Workspace
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Saved Scenarios
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Every saved scenario captures the original workload configuration
          alongside architecture recommendations, monthly cost breakdowns, and
          elastic scaling simulations in PostgreSQL — ready to open anytime via
          a shareable link.
        </p>
      </section>

      <ScenarioListClient />
    </div>
  );
}
