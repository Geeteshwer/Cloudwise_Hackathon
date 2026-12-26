"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { formatInr } from "@/config/rate-card";
import type {
  ScenarioApiError,
  ScenarioListItem,
  ScenarioListResponse,
} from "@/types/scenario";

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const SERVICE_FILTERS = ["All", "IaaS", "PaaS", "SaaS"] as const;
type ServiceFilter = (typeof SERVICE_FILTERS)[number];

/**
 * Interactive workspace dashboard listing all saved scenarios from PostgreSQL,
 * with client-side search and service-model filtering.
 */
export function ScenarioListClient() {
  const [items, setItems] = useState<ScenarioListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>("All");

  const fetchScenarios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/scenarios?limit=50&offset=0", {
        cache: "no-store",
      });
      const data = (await response.json()) as
        | ScenarioListResponse
        | ScenarioApiError;

      if (!response.ok || !data.success) {
        setError(!data.success ? data.error : `HTTP ${response.status}`);
        return;
      }

      setItems([...data.scenarios]);
      setTotal(data.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load saved scenarios from server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchScenarios();
  }, [fetchScenarios]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (serviceFilter !== "All" && item.serviceModel !== serviceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.projectName.toLowerCase().includes(q) ||
        item.workloadType.toLowerCase().includes(q) ||
        item.deploymentModel.toLowerCase().includes(q)
      );
    });
  }, [items, query, serviceFilter]);

  const handleCopy = async (id: string) => {
    const shareUrl = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/scenarios/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | ScenarioApiError
          | null;
        setError(
          data?.error ?? `Failed to delete scenario (HTTP ${response.status}).`
        );
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete scenario."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Public link access notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle p-4 text-xs text-muted">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <strong className="text-foreground">Public link access:</strong> Saved
          scenarios are accessible via their shareable{" "}
          <code className="font-mono text-foreground">/scenario/[id]</code> UUID
          link without authentication. Do not include confidential data or
          credentials in scenario titles or descriptions.
        </p>
      </div>

      {/* Toolbar: search, filter, actions */}
      <div className="cw-card flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <label htmlFor="scenario-search" className="sr-only">
              Search saved scenarios
            </label>
            <input
              id="scenario-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, project, type…"
              className="w-full rounded-lg border border-border-strong bg-surface py-2 ps-8 pe-3 text-xs text-foreground placeholder:text-muted focus:border-accent"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by service model"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-subtle p-1"
          >
            {SERVICE_FILTERS.map((filter) => {
              const active = serviceFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setServiceFilter(filter)}
                  aria-pressed={active}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-accent text-white"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">
            {loading
              ? "Loading…"
              : `${filteredItems.length} of ${total}`}
          </span>
          <button
            type="button"
            onClick={() => void fetchScenarios()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>
          <Link
            href="/estimator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            New Workload
          </Link>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchScenarios()}
            className="rounded-lg border border-danger/40 bg-surface px-3 py-1.5 text-xs font-medium text-foreground cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-border bg-surface-subtle"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        /* Empty state */
        <section className="cw-card rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Bookmark className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-foreground">
            No saved scenarios yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Configure a workload in the Estimator, analyze costs, or run the
            Scaling Simulator — then click{" "}
            <strong className="text-foreground">Save Scenario</strong> to store
            it in PostgreSQL and generate a shareable URL.
          </p>
          <Link
            href="/estimator"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Open Workload Estimator
          </Link>
        </section>
      ) : filteredItems.length === 0 ? (
        <section className="cw-card rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-foreground">
            No scenarios match your current filter
          </p>
          <p className="mt-1 text-xs text-muted">
            Try clearing the search box or switching the service model filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setServiceFilter("All");
            }}
            className="mt-4 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle cursor-pointer"
          >
            Clear Filters
          </button>
        </section>
      ) : (
        /* Scenario cards */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const isDeleting = deletingId === item.id;
            const isConfirming = confirmDeleteId === item.id;

            return (
              <article
                key={item.id}
                className="cw-card-interactive flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.projectName} ·{" "}
                        <span className="font-mono">{item.workloadType}</span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-muted">
                      {item.users.toLocaleString("en-IN")} users
                    </span>
                  </div>

                  {item.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-muted">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-text">
                      {item.serviceModel}
                    </span>
                    <span className="rounded-md bg-cyan-soft px-2 py-0.5 text-[11px] font-semibold text-cyan">
                      {item.deploymentModel}
                    </span>
                    {item.slaBreachHours > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-warning/40 bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {item.slaBreachHours} SLA breach hr
                        {item.slaBreachHours > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-subtle p-3 text-xs">
                    <div>
                      <dt className="text-muted">
                        Cheapest ({item.cheapestOptionLabel})
                      </dt>
                      <dd className="mt-0.5 font-mono font-semibold tabular-nums text-foreground">
                        {formatInr(item.cheapestMonthlyCostInr, 2)}/mo
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Elastic Compute</dt>
                      <dd className="mt-0.5 font-mono font-semibold tabular-nums text-foreground">
                        {formatInr(item.elasticMonthlyComputeCostInr, 2)}/mo
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-[11px] text-muted">
                    {formatDate(item.createdAt)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDelete(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-danger px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-60 cursor-pointer"
                        >
                          {isDeleting && (
                            <Loader2
                              className="h-3 w-3 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleCopy(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-subtle cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check
                                className="h-3 w-3 text-success"
                                aria-hidden="true"
                              />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              Share
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </button>
                        <Link
                          href={`/scenario/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                        >
                          Open
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
