import type { Metadata } from "next";
import { ScenarioListClient } from "@/components/scenarios/ScenarioListClient";

export const metadata: Metadata = {
  title: "Saved Scenarios — CloudWise",
  description:
    "Browse, open, share, and delete workload scenarios persisted in Neon PostgreSQL.",
};

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
          Phase 6 · Neon PostgreSQL + Drizzle ORM
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Saved Scenarios
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">
          Every saved scenario stores the original workload inputs alongside
          Phase 3 recommendations, Phase 4 cost breakdowns, and Phase 5 scaling
          simulations in Neon PostgreSQL — accessible anytime via a shareable
          URL.
        </p>
      </section>

      <ScenarioListClient />
    </div>
  );
}
