import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Info,
} from "lucide-react";
import { formatInr } from "@/config/rate-card";
import { isValidUuid } from "@/lib/scenarios/validation";
import { getScenarioDetailById } from "@/lib/scenarios/service";
import { RecommendationPanel } from "@/components/estimator/RecommendationPanel";
import { CostComparisonView } from "@/components/costs/CostComparisonView";
import { ScalingCharts } from "@/components/scaling/ScalingCharts";
import { CopyShareLinkButton } from "@/components/scenarios/CopyShareLinkButton";

export const instant = false;

export const metadata: Metadata = {
  title: "Scenario Details — CloudWise",
  description:
    "Shareable CloudWise scenario snapshot loaded directly from Neon PostgreSQL.",
};

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

async function ScenarioDetailLoader({ id }: { id: string }) {
  // Explicitly opt into dynamic request-time rendering under Next.js 16 Cache Components
  // so Neon HTTP fetches are never aborted during speculative prerender passes.
  await connection();

  if (!isValidUuid(id)) {
    notFound();
  }

  let scenario = null;
  try {
    scenario = await getScenarioDetailById(id.trim());
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "UNKNOWN")
        : "UNKNOWN";
    console.error("Failed to load /scenario/[id] (error code):", code);
    return (
      <section className="rounded-xl border border-danger/40 bg-danger-soft p-6 text-sm text-danger">
        <p className="font-semibold">Unable to load scenario</p>
        <p className="mt-1 text-xs">
          A temporary database error occurred while fetching this scenario.
          Please refresh the page in a moment.
        </p>
      </section>
    );
  }

  if (!scenario) {
    notFound();
  }

  const { workload, recommendation, costComparison, scalingSimulation } =
    scenario;

  return (
    <div className="space-y-6">
      {/* Header card */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent-text">
                Shared Scenario · Loaded from Neon PostgreSQL
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDate(scenario.createdAt)}
              </span>
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {scenario.title}
            </h2>

            {scenario.description && (
              <p className="text-sm leading-relaxed text-muted">
                {scenario.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CopyShareLinkButton path={`/scenario/${scenario.id}`} />
            <Link
              href="/scenarios"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Scenarios
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-[11px] text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            This URL is publicly readable without login so evaluators and
            teammates can open it directly in any browser tab.
          </span>
        </div>

        {/* Workload configuration snapshot */}
        <dl className="mt-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <dt className="text-muted">Project</dt>
            <dd className="mt-1 truncate font-semibold text-foreground">
              {workload.projectName}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <dt className="text-muted">Users</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-foreground">
              {workload.users.toLocaleString("en-IN")}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <dt className="text-muted">Avg / Peak RPS</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-foreground">
              {workload.avgRps} / {workload.peakRps}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <dt className="text-muted">Storage</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-foreground">
              {workload.storageGb} GB
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <dt className="text-muted">Egress / Mo</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-foreground">
              {workload.dataTransferGb} GB
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <dt className="text-muted">Scaling Tier</dt>
            <dd className="mt-1 font-mono font-semibold text-accent-text">
              {scalingSimulation.computeProfile.name}
            </dd>
          </div>
        </dl>

        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted">
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-1">
            Type: <strong className="font-mono text-foreground">{workload.workloadType}</strong>
          </span>
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-1">
            Approach: <strong className="font-mono text-foreground">{workload.applicationApproach}</strong>
          </span>
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-1">
            OS Control: <strong className="text-foreground">{workload.requiresOsControl ? "Yes" : "No"}</strong>
          </span>
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-1">
            On Campus: <strong className="text-foreground">{workload.mustStayOnCampus ? "Yes" : "No"}</strong>
          </span>
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-1">
            Public Cloud: <strong className="text-foreground">{workload.usesPublicCloudResources ? "Yes" : "No"}</strong>
          </span>
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-1">
            Shared Org Group: <strong className="text-foreground">{workload.sharedByCommonOrgGroup ? "Yes" : "No"}</strong>
          </span>
        </div>
      </section>

      {/* Phase 3 Recommendation */}
      <RecommendationPanel recommendation={recommendation} />

      {/* Phase 4 Cost Comparison */}
      <section
        aria-labelledby="saved-cost-heading"
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="border-b border-border pb-3">
          <h3
            id="saved-cost-heading"
            className="text-lg font-semibold text-foreground"
          >
            Saved Monthly Cost Comparison
          </h3>
        </div>
        <CostComparisonView
          costComparison={costComparison}
          workload={workload}
        />
      </section>

      {/* Phase 5 Elastic Scaling Summary + Charts */}
      <section
        aria-labelledby="saved-scaling-heading"
        className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="border-b border-border pb-3">
          <h3
            id="saved-scaling-heading"
            className="text-lg font-semibold text-foreground"
          >
            Saved Elastic Scaling Simulation ({scalingSimulation.computeProfile.name})
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Fixed monthly compute:{" "}
            <strong className="font-mono text-foreground">
              {formatInr(scalingSimulation.fixedSummary.monthlyComputeCostInr, 2)}
            </strong>{" "}
            vs Elastic:{" "}
            <strong className="font-mono text-success">
              {formatInr(scalingSimulation.elasticSummary.monthlyComputeCostInr, 2)}
            </strong>{" "}
            (Savings:{" "}
            <strong className="font-mono text-success">
              {formatInr(scalingSimulation.savings.monthlyComputeSavingsInr, 2)} /{" "}
              {scalingSimulation.savings.computeSavingsPct}%
            </strong>
            )
          </p>
        </div>

        {scalingSimulation.elasticSummary.slaBreachHours > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-soft/70 p-3.5 text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <p className="text-foreground">
              <strong>
                {scalingSimulation.elasticSummary.slaBreachHours} SLA breach hour(s)
              </strong>{" "}
              at{" "}
              <span className="font-mono">
                {scalingSimulation.slaBreachHoursList
                  .map((h) => `${String(h).padStart(2, "0")}:00`)
                  .join(", ")}
              </span>{" "}
              (total unmet:{" "}
              <span className="font-mono">
                {scalingSimulation.elasticSummary.totalUnmetCapacityRps} req/s
              </span>
              ).
            </p>
          </div>
        )}

        <ScalingCharts simulation={scalingSimulation} />
      </section>
    </div>
  );
}

function ScenarioSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface-subtle" />
      <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface-subtle" />
    </div>
  );
}

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<ScenarioSkeleton />}>
      <ScenarioDetailLoader id={id} />
    </Suspense>
  );
}
