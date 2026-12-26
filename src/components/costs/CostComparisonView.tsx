"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Info,
  TrendingDown,
} from "lucide-react";
import { formatInr } from "@/config/rate-card";
import {
  formatDisplayNote,
  isInternalVariantNote,
} from "@/lib/ui/display-copy";
import type { CostComparisonSuccess } from "@/types/cost";
import type { WorkloadInput } from "@/types/workload";

interface CostComparisonViewProps {
  costComparison: CostComparisonSuccess;
  workload: WorkloadInput;
}

/**
 * Renders the full Phase 4 Monthly Cost Comparison dashboard:
 * - Cheapest option summary + savings vs most expensive option
 * - Five comparison cards (compute, storage, egress, total, instance count)
 * - Live stacked Recharts bar chart (no hardcoded data)
 * - IaaS Small / Medium / Large tier matrix
 * - Full cost breakdown table
 * - Warnings and academic assumptions
 */
export function CostComparisonView({
  costComparison,
  workload,
}: CostComparisonViewProps) {
  const {
    options,
    iaasTierMatrix,
    selectedIaasTier,
    cheapestOption,
    mostExpensiveOption,
    savingsVsMostExpensive,
    sharedCharges,
    systemParametersUsed,
    warnings,
    academicNotes,
  } = costComparison;

  const chartData = useMemo(
    () =>
      options.map((opt) => ({
        name: opt.shortLabel,
        Compute: opt.computeCost,
        Storage: opt.storageCost,
        "Data Transfer": opt.dataTransferCost,
        total: opt.totalMonthlyCost,
      })),
    [options]
  );

  return (
    <div className="space-y-6">
      {/* Highlight summary banner */}
      <section
        aria-label="Cost comparison summary"
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <div className="cw-card rounded-xl border-success/45 bg-success-soft/50 p-5 lg:col-span-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success text-white">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-success">
                Cheapest Option (Fixed Peak Baseline)
              </p>
              <h3 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                {cheapestOption.label} —{" "}
                <span className="font-mono tabular-nums">
                  {formatInr(cheapestOption.totalMonthlyCost, 2)}/mo
                </span>
              </h3>
              <p className="mt-1 text-xs text-muted">
                For <strong className="text-foreground">{workload.projectName}</strong>{" "}
                ({workload.users.toLocaleString("en-IN")} users, peak{" "}
                {workload.peakRps} req/s, {sharedCharges.storageGb} GB storage,{" "}
                {sharedCharges.dataTransferGb} GB egress/month).
              </p>
            </div>
          </div>
        </div>

        <div className="cw-card rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              Savings vs Most Expensive
            </span>
            <TrendingDown className="h-4 w-4 text-cyan" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(savingsVsMostExpensive.amountInr, 2)}
          </p>
          <p className="mt-1 text-xs text-muted">
            <strong className="font-mono text-success">
              {savingsVsMostExpensive.percentage}% less
            </strong>{" "}
            than {mostExpensiveOption.shortLabel} (
            {formatInr(mostExpensiveOption.totalMonthlyCost, 2)}/mo)
          </p>
        </div>
      </section>

      {/* Warnings (e.g., On-premise single-node capacity exceeded) */}
      {warnings.length > 0 && (
        <section aria-label="Capacity warnings" className="space-y-2.5">
          {warnings.map((warning) => (
            <div
              key={warning}
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-soft/70 p-4 text-xs text-foreground"
            >
              <AlertTriangle
                className="mt-0.5 h-4.5 w-4.5 shrink-0 text-warning"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{formatDisplayNote(warning)}</p>
            </div>
          ))}
        </section>
      )}

      {/* Five comparison cards */}
      <section aria-labelledby="cost-cards-heading">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id="cost-cards-heading"
            className="text-sm font-semibold text-foreground"
          >
            Monthly Cost Across All 5 Options
          </h3>
          <span className="font-mono text-xs text-muted">
            {systemParametersUsed.monthlyHours} hrs/mo ·{" "}
            {Math.round(systemParametersUsed.targetUtilisation * 100)}% target
            utilisation
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {options.map((opt) => {
            const isCheapest = opt.id === cheapestOption.id;
            const isMostExpensive = opt.id === mostExpensiveOption.id;

            return (
              <article
                key={opt.id}
                className={`flex flex-col rounded-xl p-4 ${
                  isCheapest
                    ? "cw-card border-success/60 bg-success-soft/35"
                    : "cw-card"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    {opt.category}
                  </span>
                  {isCheapest ? (
                    <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
                      Cheapest
                    </span>
                  ) : isMostExpensive ? (
                    <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-semibold text-danger">
                      Highest
                    </span>
                  ) : null}
                </div>

                <h4 className="mt-1.5 text-sm font-semibold text-foreground">
                  {opt.shortLabel}
                </h4>

                <p className="mt-2 font-mono text-xl font-semibold tracking-tight tabular-nums text-foreground">
                  {formatInr(opt.totalMonthlyCost, 2)}
                </p>
                <p className="text-[11px] text-muted">per month</p>

                <dl className="mt-4 space-y-1.5 border-t border-border pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Compute</dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {formatInr(opt.computeCost, 2)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Storage</dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {formatInr(opt.storageCost, 2)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted">Egress</dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {formatInr(opt.dataTransferCost, 2)}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 rounded-md border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-[10px] text-muted">
                  {opt.instanceCount !== null
                    ? `${opt.instanceCount} × ${opt.selectedTierName}`
                    : opt.selectedTierName}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Stacked monthly total comparison chart */}
      <section
        aria-labelledby="cost-chart-heading"
        className="cw-card rounded-xl p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3
              id="cost-chart-heading"
              className="text-sm font-semibold text-foreground"
            >
              Monthly Cost Breakdown Chart (INR)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Stacked view separating Compute, Storage, and Data Transfer Out
              for every infrastructure option.
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted">
            Shared: {formatInr(sharedCharges.storageCost, 2)} storage ·{" "}
            {formatInr(sharedCharges.dataTransferCost, 2)} egress
          </span>
        </div>

        <div
          role="img"
          aria-label="Stacked bar chart comparing monthly compute, storage, and data transfer costs across all five options"
          className="mt-4 h-72 w-full rounded-lg border border-border bg-surface-subtle/40 p-3 sm:h-80"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 16, left: 10, bottom: 4 }}
            >
              <CartesianGrid
                stroke="var(--cw-border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "var(--cw-border)" }}
              />
              <YAxis
                tickFormatter={(val) =>
                  val >= 100000
                    ? `₹${(val / 100000).toFixed(1)}L`
                    : val >= 1000
                      ? `₹${Math.round(val / 1000)}k`
                      : `₹${val}`
                }
                tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={58}
              />
              <Tooltip
                formatter={(val, name) => [
                  formatInr(Number(val), 2),
                  String(name),
                ]}
                contentStyle={{
                  backgroundColor: "var(--cw-surface)",
                  borderColor: "var(--cw-border-strong)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--cw-text)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="Compute"
                stackId="total"
                fill="var(--cw-chart-blue)"
                radius={[0, 0, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="Storage"
                stackId="total"
                fill="var(--cw-chart-cyan)"
                radius={[0, 0, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="Data Transfer"
                stackId="total"
                fill="var(--cw-chart-amber)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Detailed breakdown table */}
      <section
        aria-labelledby="cost-table-heading"
        className="cw-card overflow-hidden rounded-xl"
      >
        <div className="border-b border-border px-5 py-4">
          <h3
            id="cost-table-heading"
            className="text-sm font-semibold text-foreground"
          >
            Detailed Monthly Cost Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Every total equals Compute + Storage + Data Transfer Out under the
            same workload inputs.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium uppercase tracking-wider text-muted">
                <th scope="col" className="px-5 py-3">
                  Option
                </th>
                <th scope="col" className="px-5 py-3">
                  Formula / Sizing
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Compute
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Storage
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Egress
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Total / Month
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {options.map((opt) => {
                const isCheapest = opt.id === cheapestOption.id;
                return (
                  <tr
                    key={opt.id}
                    className={isCheapest ? "bg-success-soft/30" : undefined}
                  >
                    <th
                      scope="row"
                      className="whitespace-nowrap px-5 py-3.5 font-medium text-foreground"
                    >
                      <span className="flex items-center gap-2">
                        {isCheapest && (
                          <CheckCircle2
                            className="h-4 w-4 text-success"
                            aria-hidden="true"
                          />
                        )}
                        {opt.label}
                      </span>
                    </th>
                    <td className="px-5 py-3.5 font-mono text-xs text-muted">
                      {opt.formulaSummary}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums text-foreground">
                      {formatInr(opt.computeCost, 2)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums text-foreground">
                      {formatInr(opt.storageCost, 2)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums text-foreground">
                      {formatInr(opt.dataTransferCost, 2)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-foreground">
                      {formatInr(opt.totalMonthlyCost, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* IaaS VM tier matrix (Small vs Medium vs Large) */}
      <section
        aria-labelledby="vm-matrix-heading"
        className="cw-card overflow-hidden rounded-xl"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-5 py-4">
          <div>
            <h3
              id="vm-matrix-heading"
              className="text-sm font-semibold text-foreground"
            >
              IaaS VM Tier Comparison (Small vs Medium vs Large)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Selected tier:{" "}
              <strong className="text-foreground">
                {selectedIaasTier.instanceCount} × {selectedIaasTier.tierName}
              </strong>{" "}
              (cheapest valid option for {workload.peakRps} req/s peak).
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted">
            ceil(peakRps / (capacity × 0.70))
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium uppercase tracking-wider text-muted">
                <th scope="col" className="px-5 py-3">
                  VM Tier
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Rate / hr
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Eff. Cap (70%)
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  VMs Required
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  On-Demand Total
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Reserved Total (-40%)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {iaasTierMatrix.map((tier) => (
                <tr
                  key={tier.tierId}
                  className={tier.isSelected ? "bg-accent-soft/45" : undefined}
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-5 py-3.5 font-medium text-foreground"
                  >
                    <span className="flex items-center gap-2">
                      {tier.tierName}
                      {tier.isSelected && (
                        <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Selected
                        </span>
                      )}
                    </span>
                  </th>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums text-muted">
                    {formatInr(tier.hourlyRateInr)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums text-muted">
                    {tier.effectiveCapacityRps} req/s
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                    {tier.instanceCount}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs tabular-nums text-foreground">
                    {formatInr(tier.onDemandTotalCost, 2)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-success">
                    {formatInr(tier.reservedTotalCost, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modeling assumptions */}
      <section
        aria-labelledby="cost-assumptions-heading"
        className="cw-card rounded-xl p-5"
      >
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <h3
            id="cost-assumptions-heading"
            className="text-sm font-semibold text-foreground"
          >
            Modeling Assumptions & Methodology
          </h3>
        </div>

        <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted">
          {academicNotes
            .filter((note) => !isInternalVariantNote(note))
            .map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  aria-hidden="true"
                />
                <span>{formatDisplayNote(note)}</span>
              </li>
            ))}
        </ul>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {options.map((opt) => (
            <div
              key={opt.id}
              className="rounded-lg border border-border bg-surface-subtle p-3 text-xs"
            >
              <p className="font-semibold text-foreground">{opt.label}</p>
              <ul className="mt-1.5 space-y-1 text-[11px] leading-snug text-muted">
                {opt.assumptions.map((item) => (
                  <li key={item}>• {formatDisplayNote(item)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
