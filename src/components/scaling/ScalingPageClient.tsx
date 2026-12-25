"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Gauge,
  Info,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  TrendingDown,
} from "lucide-react";
import { formatInr } from "@/config/rate-card";
import type {
  ScalingApiError,
  ScalingApiSuccess,
  ScalingComputeProfileId,
} from "@/types/scaling";
import type { WorkloadInput, WorkloadTemplateId } from "@/types/workload";
import {
  getDefaultProfileForWorkload,
  getScalingComputeProfiles,
} from "@/lib/scaling/scaling-engine";
import {
  getTemplateById,
  WORKLOAD_TEMPLATES,
} from "@/lib/templates/workload-templates";
import {
  loadActiveEstimate,
  loadActiveWorkload,
  saveActiveWorkload,
} from "@/lib/storage/active-workload";
import { ScalingCharts } from "@/components/scaling/ScalingCharts";
import { SaveScenarioButton } from "@/components/scenarios/SaveScenarioButton";

const COMPUTE_PROFILES = getScalingComputeProfiles();

const ACTION_BADGE_LABELS: Record<string, { label: string; className: string }> = {
  initial: {
    label: "Start",
    className: "bg-surface-subtle text-muted border-border",
  },
  steady: {
    label: "Steady",
    className: "bg-surface-subtle text-muted border-border",
  },
  "scale-up-requested": {
    label: "Scaling up (+1h)",
    className: "bg-warning-soft text-warning border-warning/40",
  },
  "scale-up-arrived": {
    label: "Added capacity",
    className: "bg-accent-soft text-accent-text border-accent/40",
  },
  "scale-down": {
    label: "Scaled down",
    className: "bg-success-soft text-success border-success/40",
  },
};

/**
 * Interactive client container for /scaling (Phase 5).
 *
 * - Reads the user's validated workload from sessionStorage.
 * - If no workload exists yet, displays a clear empty state guiding the user to
 *   /estimator (while also letting them intentionally load an illustrative template).
 * - Runs all simulations on the real backend endpoint: POST /api/scaling-simulation.
 */
export function ScalingPageClient() {
  const [hydrated, setHydrated] = useState(false);
  const [workload, setWorkload] = useState<WorkloadInput | null>(null);
  const [profileId, setProfileId] =
    useState<ScalingComputeProfileId>("iaas-small");
  const [result, setResult] = useState<ScalingApiSuccess | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSimulation = useCallback(
    async (nextWorkload: WorkloadInput, nextProfileId: ScalingComputeProfileId) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/scaling-simulation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workload: nextWorkload,
            profileId: nextProfileId,
          }),
        });
        const data = (await response.json()) as
          | ScalingApiSuccess
          | ScalingApiError;

        if (!response.ok || !data.ok) {
          const message = !data.ok
            ? data.details?.length
              ? `${data.error} (${data.details.join(" ")})`
              : data.error
            : `Simulation request failed (HTTP ${response.status}).`;
          setError(message);
          setResult(null);
          return;
        }

        setResult(data);
        saveActiveWorkload(data.workload);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not reach POST /api/scaling-simulation."
        );
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const savedEstimate = loadActiveEstimate();
    const savedWorkload = savedEstimate?.workload ?? loadActiveWorkload();
    if (!savedWorkload) {
      setHydrated(true);
      return;
    }

    const defaultProfile = getDefaultProfileForWorkload(savedWorkload);
    setWorkload(savedWorkload);
    setProfileId(defaultProfile.id);
    setHydrated(true);
    void runSimulation(savedWorkload, defaultProfile.id);
  }, [runSimulation]);

  const handleLoadTemplate = (templateId: WorkloadTemplateId) => {
    const tpl = getTemplateById(templateId);
    const defaultProfile = getDefaultProfileForWorkload(tpl.sample);
    setWorkload(tpl.sample);
    setProfileId(defaultProfile.id);
    saveActiveWorkload(tpl.sample);
    void runSimulation(tpl.sample, defaultProfile.id);
  };

  const handleProfileChange = (nextProfileId: ScalingComputeProfileId) => {
    setProfileId(nextProfileId);
    if (workload) {
      void runSimulation(workload, nextProfileId);
    }
  };

  // Loading before sessionStorage hydration completes
  if (!hydrated) {
    return (
      <div className="h-48 animate-pulse rounded-xl border border-border bg-surface-subtle" />
    );
  }

  // Empty state when no workload has been created/validated yet
  if (!workload) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Activity className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-xl font-semibold text-foreground">
            No active workload loaded yet
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Create and validate a workload in the Estimator to simulate its
            24-hour traffic curve, or pick an illustrative template below to
            explore elastic scaling right away.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/estimator"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Go to Workload Estimator
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 border-t border-border pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Or run with an illustrative sample template
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {WORKLOAD_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleLoadTemplate(tpl.id)}
                  className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent hover:bg-accent-soft cursor-pointer"
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const sim = result?.simulation;

  return (
    <div className="space-y-6">
      {/* Control bar */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            Simulated Workload
          </p>
          <p className="text-sm font-semibold text-foreground">
            {workload.projectName}
          </p>
          <p className="text-xs text-muted">
            24-hour curve peak{" "}
            <strong className="font-mono text-foreground">
              {Math.max(...workload.hourlyTraffic)} req/s
            </strong>{" "}
            · {workload.storageGb} GB storage · {workload.dataTransferGb} GB
            egress/month
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="scaling-template-select" className="sr-only">
            Switch workload template
          </label>
          <select
            id="scaling-template-select"
            value={workload.templateId}
            onChange={(e) =>
              handleLoadTemplate(e.target.value as WorkloadTemplateId)
            }
            disabled={loading}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-foreground focus:border-accent"
          >
            {WORKLOAD_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                Template: {tpl.name}
              </option>
            ))}
          </select>

          <label htmlFor="scaling-profile-select" className="sr-only">
            Select compute tier
          </label>
          <select
            id="scaling-profile-select"
            value={profileId}
            onChange={(e) =>
              handleProfileChange(e.target.value as ScalingComputeProfileId)
            }
            disabled={loading}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-foreground focus:border-accent"
          >
            {COMPUTE_PROFILES.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name} ({formatInr(profile.hourlyRateInr)}/hr ·{" "}
                {profile.effectiveCapacityRps} eff req/s)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void runSimulation(workload, profileId)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {loading ? "Simulating…" : "Re-run"}
          </button>

          {sim && (
            <SaveScenarioButton
              workload={workload}
              computeProfileId={profileId}
            />
          )}

          <Link
            href="/estimator"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle"
          >
            Edit Curve
          </Link>
        </div>
      </section>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Scaling simulation failed</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !sim && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-border bg-surface-subtle"
            />
          ))}
        </div>
      )}

      {sim && (
        <>
          {/* SLA Breach Warning Banner */}
          {sim.elasticSummary.slaBreachHours > 0 ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-warning/45 bg-warning-soft/75 p-4 text-sm"
            >
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-foreground">
                  {sim.elasticSummary.slaBreachHours} SLA breach{" "}
                  {sim.elasticSummary.slaBreachHours === 1 ? "hour" : "hours"}{" "}
                  detected due to {sim.parametersUsed.scaleUpDelayHours}-hour
                  scale-up delay
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Demand exceeded available 70% effective capacity at:{" "}
                  <strong className="font-mono text-foreground">
                    {sim.slaBreachHoursList
                      .map((h) => `${String(h).padStart(2, "0")}:00`)
                      .join(", ")}
                  </strong>
                  . Total unmet request capacity:{" "}
                  <strong className="font-mono text-foreground">
                    {sim.elasticSummary.totalUnmetCapacityRps} req/s
                  </strong>{" "}
                  (summed across breached hours).
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-success/40 bg-success-soft/60 p-4 text-sm">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-foreground">
                  Zero SLA breaches across all 24 hours
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Elastic scaling maintained enough 70% effective capacity at
                  every hour for the current {sim.computeProfile.name} profile.
                </p>
              </div>
            </div>
          )}

          {/* Key Metric Cards */}
          <section aria-label="Key scaling metrics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    Monthly Compute Savings
                  </span>
                  <TrendingDown
                    className="h-4 w-4 text-success"
                    aria-hidden="true"
                  />
                </div>
                <p
                  className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
                    sim.savings.monthlyComputeSavingsInr >= 0
                      ? "text-success"
                      : "text-danger"
                  }`}
                >
                  {formatInr(sim.savings.monthlyComputeSavingsInr, 2)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  <strong className="font-mono text-foreground">
                    {sim.savings.computeSavingsPct}%
                  </strong>{" "}
                  compute-only ({sim.parametersUsed.monthlyHours} hrs)
                </p>
              </div>

              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    Avg Utilisation (Elastic vs Fixed)
                  </span>
                  <Gauge
                    className="h-4 w-4 text-accent-text"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {sim.elasticSummary.averageUtilisationPct}%{" "}
                  <span className="text-sm font-normal text-muted">
                    vs {sim.fixedSummary.averageUtilisationPct}%
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Waste:{" "}
                  <strong className="font-mono text-foreground">
                    {sim.elasticSummary.wastedCapacityPct}%
                  </strong>{" "}
                  vs{" "}
                  <strong className="font-mono text-foreground">
                    {sim.fixedSummary.wastedCapacityPct}%
                  </strong>
                </p>
              </div>

              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    Instance-Hours / Month
                  </span>
                  <Activity
                    className="h-4 w-4 text-accent-text"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {sim.elasticSummary.monthlyInstanceHours.toLocaleString(
                    "en-IN"
                  )}{" "}
                  <span className="text-sm font-normal text-muted">
                    vs{" "}
                    {sim.fixedSummary.monthlyInstanceHours.toLocaleString(
                      "en-IN"
                    )}
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Elastic range {sim.elasticSummary.minRunningInstances}–
                  {sim.elasticSummary.peakRunningInstances} vs Fixed{" "}
                  {sim.fixedSummary.peakRunningInstances}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    SLA Breaches (Elastic)
                  </span>
                  <AlertTriangle
                    className={`h-4 w-4 ${
                      sim.elasticSummary.slaBreachHours > 0
                        ? "text-warning"
                        : "text-success"
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {sim.elasticSummary.slaBreachHours}{" "}
                  <span className="text-sm font-normal text-muted">
                    / 24 hrs
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Unmet:{" "}
                  <strong className="font-mono text-foreground">
                    {sim.elasticSummary.totalUnmetCapacityRps} req/s
                  </strong>{" "}
                  total
                </p>
              </div>
            </div>
          </section>

          {/* Compute-Only vs Complete Infrastructure Comparison Table */}
          <section
            aria-labelledby="strategy-summary-heading"
            className="overflow-hidden rounded-xl border border-border bg-surface"
          >
            <div className="border-b border-border px-5 py-4">
              <h3
                id="strategy-summary-heading"
                className="text-sm font-semibold text-foreground"
              >
                Fixed vs Elastic Strategy Summary (30 Days = 720 Hours)
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Compute-only cost is shown separately from complete
                infrastructure cost (which adds Storage and Data Transfer Out).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-xs font-medium uppercase tracking-wider text-muted">
                    <th scope="col" className="px-5 py-3">
                      Metric
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Fixed Peak Provisioning
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Elastic Provisioning
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Difference / Savings
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs">
                  <tr>
                    <th scope="row" className="px-5 py-3 font-medium text-foreground">
                      Total instance-hours / month
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {sim.fixedSummary.monthlyInstanceHours.toLocaleString("en-IN")} hrs
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {sim.elasticSummary.monthlyInstanceHours.toLocaleString("en-IN")} hrs
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-success">
                      {(
                        sim.fixedSummary.monthlyInstanceHours -
                        sim.elasticSummary.monthlyInstanceHours
                      ).toLocaleString("en-IN")}{" "}
                      hrs saved
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 font-medium text-foreground">
                      Monthly Compute Cost Only ({sim.computeProfile.name})
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatInr(sim.fixedSummary.monthlyComputeCostInr, 2)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatInr(sim.elasticSummary.monthlyComputeCostInr, 2)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-success">
                      {formatInr(sim.savings.monthlyComputeSavingsInr, 2)} (
                      {sim.savings.computeSavingsPct}%)
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 font-medium text-muted">
                      + Storage ({sim.sharedCharges.storageGb} GB × ₹2/GB)
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      {formatInr(sim.fixedSummary.storageCostInr, 2)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      {formatInr(sim.elasticSummary.storageCostInr, 2)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      —
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 font-medium text-muted">
                      + Data Transfer Out ({sim.sharedCharges.dataTransferGb} GB × ₹5/GB)
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      {formatInr(sim.fixedSummary.dataTransferCostInr, 2)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      {formatInr(sim.elasticSummary.dataTransferCostInr, 2)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      —
                    </td>
                  </tr>
                  <tr className="bg-surface-subtle/50 font-semibold">
                    <th scope="row" className="px-5 py-3.5 text-foreground">
                      Complete Monthly Infrastructure Cost
                    </th>
                    <td className="px-5 py-3.5 text-right font-mono text-sm tabular-nums text-foreground">
                      {formatInr(sim.fixedSummary.totalInfrastructureCostInr, 2)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm tabular-nums text-foreground">
                      {formatInr(sim.elasticSummary.totalInfrastructureCostInr, 2)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm tabular-nums text-success">
                      {formatInr(sim.savings.monthlyTotalInfraSavingsInr, 2)} (
                      {sim.savings.totalInfraSavingsPct}%)
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 font-medium text-foreground">
                      Average utilisation / Wasted capacity
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {sim.fixedSummary.averageUtilisationPct}% /{" "}
                      {sim.fixedSummary.wastedCapacityPct}% waste
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {sim.elasticSummary.averageUtilisationPct}% /{" "}
                      {sim.elasticSummary.wastedCapacityPct}% waste
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-muted">
                      Elastic reduces idle waste
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 font-medium text-foreground">
                      SLA breach hours / Unmet capacity
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {sim.fixedSummary.slaBreachHours} hrs /{" "}
                      {sim.fixedSummary.totalUnmetCapacityRps} req/s
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {sim.elasticSummary.slaBreachHours} hrs /{" "}
                      {sim.elasticSummary.totalUnmetCapacityRps} req/s
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-warning">
                      {sim.elasticSummary.slaBreachHours > 0
                        ? "Lag trade-off"
                        : "Zero lag impact"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Three interactive Recharts visualizations */}
          <ScalingCharts simulation={sim} />

          {/* Hour-by-hour simulation table */}
          <section
            aria-labelledby="hourly-table-heading"
            className="overflow-hidden rounded-xl border border-border bg-surface"
          >
            <div className="border-b border-border px-5 py-4">
              <h3
                id="hourly-table-heading"
                className="text-sm font-semibold text-foreground"
              >
                Hour-by-Hour Elastic Scaling Trace (00:00 – 23:00)
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Each decision uses only current and past traffic — never future
                hours.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle font-medium uppercase tracking-wider text-muted">
                    <th scope="col" className="px-4 py-3">
                      Hour
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Demand
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Req.
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Elastic
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Eff. Cap
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Fixed
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Util / Waste
                    </th>
                    <th scope="col" className="px-4 py-3">
                      SLA
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Action & Trace
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sim.hourlyRows.map((row) => {
                    const badge =
                      ACTION_BADGE_LABELS[row.action] ??
                      ACTION_BADGE_LABELS.steady;

                    return (
                      <tr
                        key={row.hour}
                        className={row.isSlaBreach ? "bg-danger-soft/35" : undefined}
                      >
                        <th
                          scope="row"
                          className="whitespace-nowrap px-4 py-2.5 font-mono font-medium text-foreground"
                        >
                          {row.hourLabel}
                        </th>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-foreground">
                          {row.demandRps} req/s
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-muted">
                          {row.requiredInstances}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-foreground">
                          {row.elasticInstances}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-muted">
                          {row.elasticAvailableCapacityRps}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-muted">
                          {row.fixedInstances}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-muted">
                          {row.elasticUtilisationPct}% / {row.elasticWastePct}%
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          {row.isSlaBreach ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-danger">
                              Breach (−{row.unmetCapacityRps})
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
                              OK
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`me-2 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[11px] text-muted">
                            {row.actionNote}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Assumptions */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-foreground">
                Simulation Assumptions
              </h3>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted">
              {sim.assumptions.map((note) => (
                <li key={note} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
