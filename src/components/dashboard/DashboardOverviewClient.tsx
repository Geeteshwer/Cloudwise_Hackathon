"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  ExternalLink,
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

/**
 * Live Neon PostgreSQL summary card for the dashboard homepage.
 * Displays real total saved scenarios and up to 4 most recently saved records
 * fetched from the existing GET /api/scenarios endpoint (no hardcoded metrics).
 */
export function DashboardOverviewClient() {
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

  return (
    <section
      aria-labelledby="recent-scenarios-heading"
      className="rounded-xl border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Bookmark className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="recent-scenarios-heading"
              className="text-sm font-semibold text-foreground"
            >
              Saved Scenarios (Live Database)
            </h2>
            <p className="text-xs text-muted">
              {loading
                ? "Checking Neon PostgreSQL…"
                : error
                  ? "Database summary temporarily unavailable"
                  : `${total} saved ${total === 1 ? "scenario" : "scenarios"} persisted in Neon PostgreSQL`}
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
          <p className="text-sm font-medium text-foreground">
            No saved scenarios yet
          </p>
          <p className="mt-1 max-w-md text-xs text-muted">
            Run your first workload in the Estimator, compare costs, and save it
            to Neon PostgreSQL to generate a shareable link and unlock
            side-by-side comparison.
          </p>
          <Link
            href="/estimator"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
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
              className="flex flex-col justify-between rounded-lg border border-border bg-surface-subtle/50 p-3.5 transition-colors hover:border-border-strong"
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
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent-text">
                    {item.serviceModel}
                  </span>
                  <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                    {item.deploymentModel}
                  </span>
                  {item.slaBreachHours > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded border border-warning/40 bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium text-warning">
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
                  className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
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
  );
}
