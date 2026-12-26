"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";

interface HealthResponse {
  status: string;
  application: string;
  version: string;
  commitHash: string;
  timestamp: string;
}

/**
 * Displays live backend operational status fetched from GET /api/health.
 */
export function HealthStatusCard() {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json: HealthResponse = await response.json();
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reach /api/health"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <section
      aria-labelledby="api-health-heading"
      className="cw-card rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {loading ? (
            <RefreshCw
              className="h-4.5 w-4.5 animate-spin text-muted"
              aria-hidden="true"
            />
          ) : error ? (
            <AlertCircle
              className="h-4.5 w-4.5 text-danger"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="h-4.5 w-4.5 text-success"
              aria-hidden="true"
            />
          )}
          <div>
            <h2
              id="api-health-heading"
              className="text-sm font-semibold text-foreground"
            >
              Platform API Status
            </h2>
            <p className="font-mono text-[11px] text-muted">
              Real-time health check · GET /api/health
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void checkHealth()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {loading ? "Checking…" : "Refresh"}
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-danger/35 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
        >
          Health check failed: {error}
        </div>
      ) : data ? (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
            <dt className="text-[11px] text-muted">Service</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {data.application}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
            <dt className="text-[11px] text-muted">Status</dt>
            <dd className="mt-1 font-mono font-semibold uppercase text-success">
              {data.status}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
            <dt className="text-[11px] text-muted">Version</dt>
            <dd className="mt-1 font-mono font-semibold text-foreground">
              v{data.version}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
            <dt className="text-[11px] text-muted">Build</dt>
            <dd className="mt-1 font-mono font-semibold text-cyan">
              {data.commitHash}
            </dd>
          </div>
        </dl>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl border border-border bg-surface-subtle"
            />
          ))}
        </div>
      )}
    </section>
  );
}
