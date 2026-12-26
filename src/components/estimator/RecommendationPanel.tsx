"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Info,
  Layers,
  Scale,
  XCircle,
} from "lucide-react";
import type {
  RecommendationConflict,
  RecommendationSuccess,
} from "@/types/recommendation";
import { formatDisplayNote } from "@/lib/ui/display-copy";

interface RecommendationPanelProps {
  recommendation: RecommendationSuccess;
}

function ConflictCallout({ item }: { item: RecommendationConflict }) {
  const isWarning = item.severity === "warning";

  return (
    <div
      className={`rounded-lg border p-3.5 text-xs ${
        isWarning
          ? "border-warning/40 bg-warning-soft/70"
          : "border-accent/35 bg-accent-soft/60"
      }`}
    >
      <div className="flex items-start gap-2">
        {isWarning ? (
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
        ) : (
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
            aria-hidden="true"
          />
        )}
        <div className="space-y-1">
          <p className="font-semibold text-foreground">{item.title}</p>
          <p className="text-muted">{item.detail}</p>
          <p className="text-foreground">
            <span className="font-medium">Precedence resolution:</span>{" "}
            {item.resolution}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Displays the complete Phase 3 recommendation output for a validated workload:
 * - Recommended Service Model (IaaS / PaaS / SaaS) + rule ID
 * - Recommended Deployment Model (Public / Private / Hybrid / Community) + rule ID
 * - Conflict & precedence resolution notices
 * - Assumptions, advantages, trade-offs, and reasons alternatives were rejected
 */
export function RecommendationPanel({
  recommendation,
}: RecommendationPanelProps) {
  const { serviceModel, deploymentModel, crossModelNotes, evaluatedAtContext } =
    recommendation;

  const allConflicts = [
    ...serviceModel.conflicts,
    ...deploymentModel.conflicts,
    ...crossModelNotes,
  ];

  return (
    <section
      aria-labelledby="recommendation-results-heading"
      aria-live="polite"
      className="cw-card space-y-5 rounded-2xl border-accent/40 p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-highlight/35 bg-highlight-soft px-2.5 py-0.5 text-[11px] font-semibold text-highlight">
            Rule-Based Recommendation
          </div>
          <h3
            id="recommendation-results-heading"
            className="mt-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl"
          >
            Recommended Architecture for {evaluatedAtContext.projectName}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {evaluatedAtContext.users.toLocaleString("en-IN")} users · Avg{" "}
            {evaluatedAtContext.avgRps} req/s · Peak {evaluatedAtContext.peakRps}{" "}
            req/s · {evaluatedAtContext.storageGb} GB storage ·{" "}
            {evaluatedAtContext.dataTransferGb} GB egress/month
          </p>
        </div>

        <Link
          href="/how-we-decide"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface"
        >
          How Decisions Work
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Conflicts / precedence notes */}
      {allConflicts.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Input Conflicts & Precedence Notes ({allConflicts.length})
          </p>
          {allConflicts.map((item) => (
            <ConflictCallout key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Primary two-column cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Service Model card */}
        <article className="flex flex-col rounded-xl border border-border bg-surface-subtle/40 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
                <Layers className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Service Model
                </p>
                <h4 className="text-xl font-semibold text-foreground">
                  {serviceModel.model}
                </h4>
              </div>
            </div>
            <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-accent-text">
              Rule {serviceModel.matchedRuleId}
            </span>
          </div>

          <p className="mt-1 text-xs font-medium text-muted">
            {serviceModel.fullName} · {serviceModel.matchedRuleTitle}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-foreground">
            {serviceModel.explanation}
          </p>

          {/* Assumptions */}
          <div className="mt-4 rounded-lg border border-border bg-surface p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Key Assumptions
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-muted">
              {serviceModel.assumptions.map((assumption) => (
                <li key={assumption} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  <span>{formatDisplayNote(assumption)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Advantages */}
          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Advantages
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-foreground">
              {serviceModel.advantages.map((adv) => (
                <li key={adv} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-success">
                    +
                  </span>
                  <span>{formatDisplayNote(adv)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Trade-offs */}
          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-warning">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              Trade-offs
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-muted">
              {serviceModel.tradeoffs.map((tradeoff) => (
                <li key={tradeoff} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-warning">
                    −
                  </span>
                  <span>{formatDisplayNote(tradeoff)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Alternatives not selected */}
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Why Other Service Models Were Not Selected
            </p>
            <ul className="mt-2.5 space-y-2">
              {serviceModel.alternatives.map((alt) => (
                <li
                  key={alt.model}
                  className="rounded-lg border border-border bg-surface p-3 text-xs"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-foreground">
                    <XCircle
                      className="h-3.5 w-3.5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                    {alt.model} ({alt.name})
                  </p>
                  <p className="mt-1 text-muted">{alt.reasonNotSelected}</p>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* Deployment Model card */}
        <article className="flex flex-col rounded-xl border border-border bg-surface-subtle/40 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-highlight text-white">
                <Cloud className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Deployment Model
                </p>
                <h4 className="text-xl font-semibold text-foreground">
                  {deploymentModel.model}
                </h4>
              </div>
            </div>
            <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-accent-text">
              Rule {deploymentModel.matchedRuleId}
            </span>
          </div>

          <p className="mt-1 text-xs font-medium text-muted">
            {deploymentModel.matchedRuleTitle}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-foreground">
            {deploymentModel.explanation}
          </p>

          {/* Assumptions */}
          <div className="mt-4 rounded-lg border border-border bg-surface p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Key Assumptions
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-muted">
              {deploymentModel.assumptions.map((assumption) => (
                <li key={assumption} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  <span>{assumption}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Advantages */}
          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Advantages
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-foreground">
              {deploymentModel.advantages.map((adv) => (
                <li key={adv} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-success">
                    +
                  </span>
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Trade-offs */}
          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-warning">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              Trade-offs
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-muted">
              {deploymentModel.tradeoffs.map((tradeoff) => (
                <li key={tradeoff} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-warning">
                    −
                  </span>
                  <span>{tradeoff}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Alternatives not selected */}
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Why Other Deployment Models Were Not Selected
            </p>
            <ul className="mt-2.5 space-y-2">
              {deploymentModel.alternatives.map((alt) => (
                <li
                  key={alt.model}
                  className="rounded-lg border border-border bg-surface p-3 text-xs"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-foreground">
                    <XCircle
                      className="h-3.5 w-3.5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                    {alt.model}
                  </p>
                  <p className="mt-1 text-muted">{alt.reasonNotSelected}</p>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}
