"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Gauge,
  GitCompare,
  Loader2,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
  X,
} from "lucide-react";
import { formatInr } from "@/config/rate-card";
import type {
  CompareApiError,
  CompareApiSuccess,
  ScenarioComparisonReport,
} from "@/types/compare";
import {
  MAX_COMPARE_SCENARIOS,
  MIN_COMPARE_SCENARIOS,
} from "@/types/compare";
import type {
  ScenarioApiError,
  ScenarioListItem,
  ScenarioListResponse,
} from "@/types/scenario";
import { exportComparisonPdf } from "@/lib/compare/export-pdf";
import { CompareCharts } from "@/components/compare/CompareCharts";
import { CompareTable } from "@/components/compare/CompareTable";

/**
 * Interactive Scenario Comparison & Decision Dashboard client container.
 */
export function ComparePageClient() {
  const [available, setAvailable] = useState<ScenarioListItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pickerId, setPickerId] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [report, setReport] = useState<ScenarioComparisonReport | null>(null);
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const fetchScenarioList = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const response = await fetch("/api/scenarios?limit=100&offset=0", {
        cache: "no-store",
      });
      const data = (await response.json()) as
        | ScenarioListResponse
        | ScenarioApiError;

      if (!response.ok || !data.success) {
        setListError(!data.success ? data.error : `HTTP ${response.status}`);
        return;
      }

      setAvailable([...data.scenarios]);

      // Respect ?ids=... URL parameter if present on initial load
      if (typeof window !== "undefined") {
        const urlIds = (
          new URLSearchParams(window.location.search).get("ids") ?? ""
        )
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);
        if (urlIds.length >= MIN_COMPARE_SCENARIOS) {
          const unique = Array.from(new Set(urlIds)).slice(
            0,
            MAX_COMPARE_SCENARIOS
          );
          setSelectedIds(unique);
        }
      }
    } catch (err) {
      setListError(
        err instanceof Error
          ? err.message
          : "Could not load saved scenarios from Neon PostgreSQL."
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void fetchScenarioList();
  }, [fetchScenarioList]);

  const runComparison = useCallback(async (ids: string[]) => {
    if (ids.length < MIN_COMPARE_SCENARIOS) {
      setReport(null);
      return;
    }

    setComparing(true);
    setCompareError(null);
    setExportMessage(null);
    setExportError(null);

    try {
      const query = encodeURIComponent(ids.join(","));
      const response = await fetch(`/api/scenarios/compare?ids=${query}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as
        | CompareApiSuccess
        | CompareApiError;

      if (!response.ok || !data.success) {
        const details = !data.success && data.details?.length
          ? ` (${data.details.join(" ")})`
          : !data.success && data.missingIds?.length
            ? ` (Missing IDs: ${data.missingIds.join(", ")})`
            : "";
        setCompareError(
          `${!data.success ? data.error : `HTTP ${response.status}`}${details}`
        );
        setReport(null);
        return;
      }

      setReport(data.report);
      if (typeof window !== "undefined") {
        const nextUrl = `/compare?ids=${encodeURIComponent(ids.join(","))}`;
        window.history.replaceState(null, "", nextUrl);
      }
    } catch (err) {
      setCompareError(
        err instanceof Error
          ? err.message
          : "Failed to run scenario comparison."
      );
      setReport(null);
    } finally {
      setComparing(false);
    }
  }, []);

  // Auto-run comparison when user already has >=2 valid URL-provided IDs
  useEffect(() => {
    if (!loadingList && selectedIds.length >= MIN_COMPARE_SCENARIOS) {
      void runComparison(selectedIds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingList]);

  const unselectedOptions = useMemo(
    () => available.filter((item) => !selectedIds.includes(item.id)),
    [available, selectedIds]
  );

  const handleAddScenario = (idToAdd?: string) => {
    const id = idToAdd ?? pickerId;
    if (!id) return;
    if (selectedIds.includes(id)) {
      setCompareError("This scenario is already selected. Duplicate selection is not allowed.");
      return;
    }
    if (selectedIds.length >= MAX_COMPARE_SCENARIOS) {
      setCompareError(`You can compare at most ${MAX_COMPARE_SCENARIOS} scenarios.`);
      return;
    }
    const next = [...selectedIds, id];
    setSelectedIds(next);
    setPickerId("");
    setCompareError(null);
    setReport(null);
  };

  const handleRemoveScenario = (id: string) => {
    const next = selectedIds.filter((s) => s !== id);
    setSelectedIds(next);
    setCompareError(null);
    if (next.length < MIN_COMPARE_SCENARIOS) {
      setReport(null);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", "/compare");
      }
    } else {
      setReport(null);
    }
  };

  const handleExportPdf = async () => {
    if (!report || exporting) return;
    setExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const filename = await exportComparisonPdf(report);
      setExportMessage(`Exported PDF report: ${filename}`);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Could not generate PDF report."
      );
    } finally {
      setExporting(false);
    }
  };

  if (loadingList) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-xl border border-border bg-surface-subtle" />
        <div className="h-64 animate-pulse rounded-xl border border-border bg-surface-subtle" />
      </div>
    );
  }

  if (listError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft p-5 text-sm text-danger"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Unable to load saved scenarios</p>
            <p className="mt-0.5 text-xs">{listError}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchScenarioList()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 bg-surface px-3 py-1.5 text-xs font-medium text-foreground cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  if (available.length === 0) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
          <GitCompare className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-foreground">
          No saved scenarios available yet
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Save at least two workload scenarios in Neon PostgreSQL before running
          a side-by-side comparison.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/estimator"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Open Workload Estimator
          </Link>
          <Link
            href="/scenarios"
            className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-subtle"
          >
            View Saved Scenarios
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Selector control panel */}
      <section
        aria-labelledby="compare-selector-heading"
        className="cw-card rounded-xl p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="compare-selector-heading"
              className="text-sm font-semibold text-foreground"
            >
              Select Scenarios to Compare ({selectedIds.length} /{" "}
              {MAX_COMPARE_SCENARIOS})
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Choose between {MIN_COMPARE_SCENARIOS} and {MAX_COMPARE_SCENARIOS}{" "}
              unique saved scenarios from Neon PostgreSQL.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchScenarioList()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh List
          </button>
        </div>

        {/* Add picker */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <label htmlFor="compare-scenario-picker" className="sr-only">
            Choose a saved scenario to add
          </label>
          <select
            id="compare-scenario-picker"
            value={pickerId}
            onChange={(e) => setPickerId(e.target.value)}
            disabled={selectedIds.length >= MAX_COMPARE_SCENARIOS}
            className="min-w-[240px] flex-1 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-foreground focus:border-accent sm:max-w-md"
          >
            <option value="">
              {selectedIds.length >= MAX_COMPARE_SCENARIOS
                ? `Maximum ${MAX_COMPARE_SCENARIOS} scenarios selected`
                : unselectedOptions.length === 0
                  ? "All saved scenarios already selected"
                  : "Pick a saved scenario…"}
            </option>
            {unselectedOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} ({item.serviceModel} · {item.deploymentModel} ·{" "}
                {formatInr(item.cheapestMonthlyCostInr, 0)}/mo)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleAddScenario()}
            disabled={!pickerId || selectedIds.length >= MAX_COMPARE_SCENARIOS}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>

          <button
            type="button"
            onClick={() => void runComparison(selectedIds)}
            disabled={selectedIds.length < MIN_COMPARE_SCENARIOS || comparing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {comparing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {comparing ? "Comparing…" : "Compare Selected"}
          </button>

          {report && (
            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3.5 py-2 text-xs font-medium text-accent-text hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {exporting ? "Exporting…" : "Export PDF Report"}
            </button>
          )}
        </div>

        {/* Selected scenario chips */}
        {selectedIds.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {selectedIds.map((id) => {
              const info = available.find((item) => item.id === id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground"
                >
                  <span>{info ? info.title : `ID: ${id.slice(0, 8)}…`}</span>
                  {info && (
                    <Link
                      href={`/scenario/${id}`}
                      aria-label={`Open ${info.title}`}
                      className="text-accent-text hover:opacity-80"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveScenario(id)}
                    aria-label={`Remove ${info ? info.title : id}`}
                    className="rounded p-0.5 text-muted hover:bg-surface hover:text-danger cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {available.length === 1 && (
          <p className="mt-3 text-xs text-warning">
            Only 1 saved scenario exists right now. Save one more scenario in
            the Estimator to enable side-by-side comparison.
          </p>
        )}

        {/* Export / error status messages */}
        {exportMessage && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {exportMessage}
          </p>
        )}
        {exportError && (
          <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs text-danger">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            PDF export failed: {exportError}
          </p>
        )}
      </section>

      {/* Comparison API error */}
      {compareError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Comparison error</p>
            <p className="mt-0.5 text-xs">{compareError}</p>
          </div>
        </div>
      )}

      {/* Results */}
      {report && (
        <div className="space-y-6">
          {/* Decision Verdict */}
          <section
            aria-labelledby="decision-verdict-heading"
            className={`cw-card rounded-2xl p-5 sm:p-6 ${
              report.verdict.isSplitDecision
                ? "border-accent/45 bg-accent-soft/35"
                : "border-success/45 bg-success-soft/40"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white ${
                  report.verdict.isSplitDecision ? "bg-accent" : "bg-success"
                }`}
              >
                <Scale className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Deterministic Decision Verdict
                </p>
                <h3
                  id="decision-verdict-heading"
                  className="mt-1 text-lg font-semibold text-foreground sm:text-xl"
                >
                  {report.verdict.headline}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {report.verdict.explanation}
                </p>
              </div>
            </div>

            {/* 4 Dimension Leaders */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <LeaderCard
                icon={Award}
                iconClass="bg-accent-soft text-accent-text"
                label={report.leaders.cheapestInfrastructure.label}
                winners={report.leaders.cheapestInfrastructure.winnerTitles}
                detail={report.leaders.cheapestInfrastructure.detail}
              />
              <LeaderCard
                icon={Gauge}
                iconClass="bg-cyan-soft text-cyan"
                label={report.leaders.bestCostEfficiency.label}
                winners={report.leaders.bestCostEfficiency.winnerTitles}
                detail={report.leaders.bestCostEfficiency.detail}
              />
              <LeaderCard
                icon={ShieldCheck}
                iconClass="bg-success-soft text-success"
                label={report.leaders.lowestSlaBreaches.label}
                winners={report.leaders.lowestSlaBreaches.winnerTitles}
                detail={report.leaders.lowestSlaBreaches.detail}
              />
              <LeaderCard
                icon={TrendingDown}
                iconClass="bg-highlight-soft text-highlight"
                label={report.leaders.highestScalingSavings.label}
                winners={report.leaders.highestScalingSavings.winnerTitles}
                detail={report.leaders.highestScalingSavings.detail}
              />
            </div>
          </section>

          {/* 4 Interactive Recharts Visualizations */}
          <CompareCharts report={report} />

          {/* Detailed Side-by-Side Comparison Matrix */}
          <CompareTable report={report} />
        </div>
      )}
    </div>
  );
}

function LeaderCard({
  icon: Icon,
  iconClass,
  label,
  winners,
  detail,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  label: string;
  winners: readonly string[];
  detail: string;
}) {
  return (
    <div className="cw-card rounded-xl p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-muted">{label}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${iconClass}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 truncate text-sm font-semibold text-foreground">
        {winners.length > 0 ? winners.join(" & ") : "N/A"}
      </p>
      <p className="mt-1 text-[11px] leading-snug text-muted">{detail}</p>
    </div>
  );
}
