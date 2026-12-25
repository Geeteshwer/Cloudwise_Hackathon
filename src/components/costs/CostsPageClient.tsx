"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { EstimateApiError, EstimateApiSuccess } from "@/types/cost";
import type { WorkloadInput, WorkloadTemplateId } from "@/types/workload";
import {
  getTemplateById,
  WORKLOAD_TEMPLATES,
} from "@/lib/templates/workload-templates";
import {
  loadActiveEstimate,
  loadActiveWorkload,
  saveActiveEstimate,
} from "@/lib/storage/active-workload";
import { CostComparisonView } from "@/components/costs/CostComparisonView";
import { SaveScenarioButton } from "@/components/scenarios/SaveScenarioButton";

/**
 * Interactive client container for /costs.
 * - Picks up the latest validated workload/estimate saved in this tab from /estimator.
 * - Also allows selecting any of the 5 templates and recalculating directly via
 *   the real POST /api/estimate backend endpoint.
 */
export function CostsPageClient() {
  const [estimate, setEstimate] = useState<EstimateApiSuccess | null>(null);
  const [activeWorkload, setActiveWorkload] = useState<WorkloadInput>(
    WORKLOAD_TEMPLATES[0].sample
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const runEstimate = useCallback(async (workload: WorkloadInput) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });

      const data = (await response.json()) as
        | EstimateApiSuccess
        | EstimateApiError;

      if (!response.ok || !data.ok) {
        const message = !data.ok
          ? data.details?.length
            ? `${data.error} (${data.details.join(" ")})`
            : data.error
          : `Request failed with status ${response.status}`;
        setError(message);
        setEstimate(null);
        return;
      }

      setEstimate(data);
      setActiveWorkload(data.workload);
      saveActiveEstimate(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach POST /api/estimate."
      );
      setEstimate(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedEstimate = loadActiveEstimate();
    if (savedEstimate) {
      setEstimate(savedEstimate);
      setActiveWorkload(savedEstimate.workload);
      setHydrated(true);
      return;
    }

    const savedWorkload = loadActiveWorkload() ?? WORKLOAD_TEMPLATES[0].sample;
    setActiveWorkload(savedWorkload);
    setHydrated(true);
    void runEstimate(savedWorkload);
  }, [runEstimate]);

  const handleTemplateSelect = (templateId: WorkloadTemplateId) => {
    const template = getTemplateById(templateId);
    setActiveWorkload(template.sample);
    void runEstimate(template.sample);
  };

  return (
    <div className="space-y-6">
      {/* Control bar */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            Active Workload Source
          </p>
          <p className="text-sm font-semibold text-foreground">
            {activeWorkload.projectName}
          </p>
          <p className="text-xs text-muted">
            {activeWorkload.users.toLocaleString("en-IN")} users · Peak{" "}
            {activeWorkload.peakRps} req/s · {activeWorkload.storageGb} GB
            storage · {activeWorkload.dataTransferGb} GB egress/mo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="costs-template-select" className="sr-only">
            Switch workload template
          </label>
          <select
            id="costs-template-select"
            value={activeWorkload.templateId}
            onChange={(e) =>
              handleTemplateSelect(e.target.value as WorkloadTemplateId)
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

          <button
            type="button"
            onClick={() => void runEstimate(activeWorkload)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {loading ? "Calculating…" : "Calculate Cost"}
          </button>

          {estimate && (
            <SaveScenarioButton workload={estimate.workload} />
          )}

          <Link
            href="/estimator"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Workload
          </Link>
        </div>
      </section>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Cost calculation failed</p>
              <p className="mt-0.5 text-xs">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void runEstimate(activeWorkload)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 bg-surface px-3 py-1.5 text-xs font-medium text-foreground cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {(!hydrated || loading) && !estimate && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-border bg-surface-subtle"
            />
          ))}
        </div>
      )}

      {/* Results */}
      {estimate && (
        <CostComparisonView
          costComparison={estimate.costComparison}
          workload={estimate.workload}
        />
      )}
    </div>
  );
}
