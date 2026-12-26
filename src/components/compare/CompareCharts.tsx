"use client";

import { useMemo, useState } from "react";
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
import { formatInr } from "@/config/rate-card";
import type { ScenarioComparisonReport } from "@/types/compare";

interface CompareChartsProps {
  report: ScenarioComparisonReport;
}

function shortTitle(title: string): string {
  return title.length > 18 ? `${title.slice(0, 16)}…` : title;
}

function formatAxisInr(val: number): string {
  if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (Math.abs(val) >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${Math.round(val)}`;
}

function resolveFullTitle(
  label: unknown,
  payload?: ReadonlyArray<{ payload?: { fullTitle?: string } }>
): string {
  const fromPayload = payload?.[0]?.payload?.fullTitle;
  return typeof fromPayload === "string" && fromPayload.length > 0
    ? fromPayload
    : String(label ?? "");
}

/**
 * Four interactive Recharts visualizations driven strictly by selected
 * Neon PostgreSQL scenario snapshots.
 */
export function CompareCharts({ report }: CompareChartsProps) {
  const [includeSaas, setIncludeSaas] = useState(false);

  const monthlyCostData = useMemo(
    () =>
      report.scenarios.map((s) => ({
        name: shortTitle(s.title),
        fullTitle: s.title,
        "On-Demand IaaS": s.iaasOnDemandMonthly ?? 0,
        "Reserved IaaS": s.iaasReservedMonthly ?? 0,
        PaaS: s.paasMonthly ?? 0,
        ...(includeSaas ? { SaaS: s.saasMonthly ?? 0 } : {}),
        "On-Premise": s.onPremiseMonthly ?? 0,
      })),
    [report.scenarios, includeSaas]
  );

  const scalingCostData = useMemo(
    () =>
      report.scenarios.map((s) => ({
        name: shortTitle(s.title),
        fullTitle: s.title,
        "Fixed Compute": s.fixedComputeMonthly ?? 0,
        "Elastic Compute": s.elasticComputeMonthly ?? 0,
      })),
    [report.scenarios]
  );

  const slaData = useMemo(
    () =>
      report.scenarios.map((s) => ({
        name: shortTitle(s.title),
        fullTitle: s.title,
        "SLA Breach Hours": s.slaBreachHours ?? 0,
      })),
    [report.scenarios]
  );

  const savingsData = useMemo(
    () =>
      report.scenarios.map((s) => ({
        name: shortTitle(s.title),
        fullTitle: s.title,
        "Monthly Compute Savings (INR)": s.scalingSavingsMonthly ?? 0,
        savingsPct: s.scalingSavingsPct ?? 0,
      })),
    [report.scenarios]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Monthly Cost Comparison */}
      <section
        aria-labelledby="cmp-cost-chart"
        className="rounded-xl border border-border bg-surface p-5 lg:col-span-2"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="cmp-cost-chart"
              className="text-sm font-semibold text-foreground"
            >
              1. Monthly Cost Comparison Across Scenarios (INR/month)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Uses exact saved Phase 4 totals. SaaS is hidden by default when
              high user counts dwarf infrastructure bars — toggle to include it.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={includeSaas}
              onChange={(e) => setIncludeSaas(e.target.checked)}
              className="h-3.5 w-3.5 accent-accent"
            />
            Include SaaS bar
          </label>
        </div>

        <div
          role="img"
          aria-label="Grouped bar chart comparing monthly costs in INR across selected scenarios"
          className="mt-4 h-72 w-full rounded-lg border border-border bg-surface-subtle/40 p-3 sm:h-80"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyCostData}
              margin={{ top: 12, right: 16, left: 8, bottom: 4 }}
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
                tickFormatter={formatAxisInr}
                tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={58}
              />
              <Tooltip
                labelFormatter={(label, payload) =>
                  resolveFullTitle(
                    label,
                    payload as ReadonlyArray<{ payload?: { fullTitle?: string } }>
                  )
                }
                formatter={(val, name) => [formatInr(Number(val), 2), String(name)]}
                contentStyle={{
                  backgroundColor: "var(--cw-surface)",
                  borderColor: "var(--cw-border-strong)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--cw-text)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="On-Demand IaaS" fill="var(--cw-accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Reserved IaaS" fill="var(--cw-success)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="PaaS" fill="#6366f1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              {includeSaas && (
                <Bar dataKey="SaaS" fill="var(--cw-danger)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              )}
              <Bar dataKey="On-Premise" fill="var(--cw-warning)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Fixed vs Elastic Compute Cost */}
      <section
        aria-labelledby="cmp-scaling-cost-chart"
        className="rounded-xl border border-border bg-surface p-5"
      >
        <h3
          id="cmp-scaling-cost-chart"
          className="text-sm font-semibold text-foreground"
        >
          2. Fixed vs Elastic Provisioning Cost (Compute Only)
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Monthly compute expenditure across 720 hours from Phase 5 snapshots.
        </p>

        <div
          role="img"
          aria-label="Bar chart comparing fixed peak versus elastic monthly compute costs in INR"
          className="mt-4 h-64 w-full rounded-lg border border-border bg-surface-subtle/40 p-3"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={scalingCostData}
              margin={{ top: 12, right: 12, left: 6, bottom: 4 }}
            >
              <CartesianGrid stroke="var(--cw-border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--cw-border)" }} />
              <YAxis tickFormatter={formatAxisInr} tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }} tickLine={false} axisLine={false} width={54} />
              <Tooltip
                labelFormatter={(label, payload) =>
                  resolveFullTitle(
                    label,
                    payload as ReadonlyArray<{ payload?: { fullTitle?: string } }>
                  )
                }
                formatter={(val, name) => [formatInr(Number(val), 2), String(name)]}
                contentStyle={{
                  backgroundColor: "var(--cw-surface)",
                  borderColor: "var(--cw-border-strong)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--cw-text)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Fixed Compute" fill="var(--cw-warning)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Elastic Compute" fill="var(--cw-success)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. SLA Breach Hours Comparison */}
      <section
        aria-labelledby="cmp-sla-chart"
        className="rounded-xl border border-border bg-surface p-5"
      >
        <h3 id="cmp-sla-chart" className="text-sm font-semibold text-foreground">
          3. SLA Breach Hours Comparison (per 24h Cycle)
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Lower is better. Reflects hours where demand exceeded 70% effective
          capacity under the 1-hour scale-up delay.
        </p>

        <div
          role="img"
          aria-label="Bar chart comparing SLA breach hours per 24-hour cycle across scenarios"
          className="mt-4 h-64 w-full rounded-lg border border-border bg-surface-subtle/40 p-3"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={slaData}
              margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid stroke="var(--cw-border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--cw-border)" }} />
              <YAxis allowDecimals={false} tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
              <Tooltip
                labelFormatter={(label, payload) =>
                  resolveFullTitle(
                    label,
                    payload as ReadonlyArray<{ payload?: { fullTitle?: string } }>
                  )
                }
                formatter={(val) => [`${String(val)} hour(s)`, "SLA Breach Hours"]}
                contentStyle={{
                  backgroundColor: "var(--cw-surface)",
                  borderColor: "var(--cw-border-strong)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--cw-text)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="SLA Breach Hours" fill="var(--cw-danger)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 4. Elastic Scaling Savings Comparison */}
      <section
        aria-labelledby="cmp-savings-chart"
        className="rounded-xl border border-border bg-surface p-5 lg:col-span-2"
      >
        <h3
          id="cmp-savings-chart"
          className="text-sm font-semibold text-foreground"
        >
          4. Monthly Elastic Scaling Savings Comparison (INR/month)
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Compute savings achieved by elastic scaling versus fixed peak
          provisioning over 30 days (720 hours).
        </p>

        <div
          role="img"
          aria-label="Bar chart comparing monthly elastic scaling compute savings in INR across scenarios"
          className="mt-4 h-64 w-full rounded-lg border border-border bg-surface-subtle/40 p-3"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={savingsData}
              margin={{ top: 12, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid stroke="var(--cw-border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--cw-border)" }} />
              <YAxis tickFormatter={formatAxisInr} tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }} tickLine={false} axisLine={false} width={58} />
              <Tooltip
                labelFormatter={(label, payload) =>
                  resolveFullTitle(
                    label,
                    payload as ReadonlyArray<{ payload?: { fullTitle?: string } }>
                  )
                }
                formatter={(val) => [
                  formatInr(Number(val), 2),
                  "Monthly Compute Savings",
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
              <Bar dataKey="Monthly Compute Savings (INR)" fill="var(--cw-accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
