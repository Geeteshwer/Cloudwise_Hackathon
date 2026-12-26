"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Clock,
  ExternalLink,
  Layers,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { formatInr } from "@/config/rate-card";
import type {
  ScenarioApiError,
  ScenarioListItem,
  ScenarioListResponse,
} from "@/types/scenario";

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

interface DashboardOverviewClientProps {
  rateCardCount: number;
}

/**
 * Displays live KPI metrics and the 4 most recently saved scenarios from
 * Neon PostgreSQL via GET /api/scenarios — zero fabricated statistics.
 */
export function DashboardOverviewClient({
  rateCardCount,
}: DashboardOverviewClientProps) {
  const [recent, setRecent] = useState<ScenarioListItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/scenarios?limit=4&offset=0", {
        cache: "no-store",
      });
      const data = (await response.json()) as
        | ScenarioListResponse
        | ScenarioApiError;

      if (!response.ok || !data.success) {
        setError(!data.success ? data.error : `HTTP ${response.status}`);
        return;
      }

      setRecent([...data.scenarios]);
      setTotal(data.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load saved scenarios right now."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  const latestActivity = recent[0] ? formatShortDate(recent[0].createdAt) : "None yet";

  return (
    <div className="space-y-6">
      {/* Live Key Metrics strip */}
      <section aria-label="Workspace key metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="cw-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Saved Scenarios
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {loading ? "—" : error ? "N/A" : total.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-xs text-muted">
              {error
                ? "Database unavailable"
                : "Persisted in Neon PostgreSQL"}
            </p>
          </div>

          <div className="cw-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Latest Scenario Activity
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-soft text-cyan">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 truncate text-xl font-semibold tracking-tight text-foreground">
              {loading ? "—" : error ? "N/A" : latestActivity}
            </p>
            <p className="mt-1 truncate text-xs text-muted">
              {recent[0] ? recent[0].title : "Save a scenario to start tracking"}
            </p>
          </div>

          <div className="cw-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Optimization Engines
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-highlight-soft text-highlight">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              5 Models
            </p>
            <p className="mt-1 text-xs text-muted">
              IaaS, Reserved, PaaS, SaaS & On-Prem
            </p>
          </div>

          <div className="cw-card rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Active Rate Card Tiers
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success-soft text-success">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {rateCardCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              Centralized INR pricing config
            </p>
          </div>
        </div>
      </section>

      {/* Recent Saved Scenarios panel */}
      <section
        aria-labelledby="recent-scenarios-heading"
        className="cw-card rounded-xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
              <Bookmark className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="recent-scenarios-heading"
                className="text-sm font-semibold text-foreground"
              >
                Recent Saved Scenarios
              </h2>
              <p className="text-xs text-muted">
                {loading
                  ? "Syncing with PostgreSQL workspace…"
                  : error
                    ? "Unable to fetch latest snapshots"
                    : `${total} total ${total === 1 ? "scenario" : "scenarios"} saved across your workspace`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadRecent()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
            <Link
              href="/scenarios"
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/35 bg-danger-soft px-4 py-3 text-xs text-danger"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadRecent()}
              className="rounded-md border border-danger/40 bg-surface px-2.5 py-1 font-medium text-foreground cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-lg border border-border bg-surface-subtle"
              />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-subtle/50 px-4 py-8 text-center">
            <p className="text-sm font-semibold text-foreground">
              No saved scenarios yet
            </p>
            <p className="mt-1 max-w-md text-xs text-muted">
              Run your first workload in the Estimator, review cost breakdowns,
              and save a snapshot to generate a shareable link and unlock
              side-by-side comparison.
            </p>
            <Link
              href="/estimator"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Create First Scenario
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((item) => (
              <article
                key={item.id}
                className="cw-card-interactive flex flex-col justify-between rounded-lg p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-xs font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <span className="shrink-0 text-[10px] text-muted">
                      {formatShortDate(item.createdAt)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent-text">
                      {item.serviceModel}
                    </span>
                    <span className="rounded bg-cyan-soft px-1.5 py-0.5 text-[10px] font-semibold text-cyan">
                      {item.deploymentModel}
                    </span>
                    {item.slaBreachHours > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-warning/40 bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">
                        <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                        {item.slaBreachHours}h SLA
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px]">
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatInr(item.cheapestMonthlyCostInr, 0)}/mo
                  </span>
                  <Link
                    href={`/scenario/${item.id}`}
                    aria-label={`Open scenario ${item.title}`}
                    className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
