"use client";

import { useMemo } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInr } from "@/config/rate-card";
import type { ScalingSimulationSuccess } from "@/types/scaling";

interface ScalingChartsProps {
  simulation: ScalingSimulationSuccess;
}

/**
 * Three interactive Recharts visualizations driven strictly by live simulation output:
 * 1. Traffic vs Available Capacity (demand vs elastic & fixed 70% effective capacity)
 * 2. Instance Scaling (required vs elastic running vs fixed instances)
 * 3. Cost Comparison (compute-only vs complete infrastructure cost)
 */
export function ScalingCharts({ simulation }: ScalingChartsProps) {
  const { hourlyRows, fixedSummary, elasticSummary, computeProfile } =
    simulation;

  const capacityData = useMemo(
    () =>
      hourlyRows.map((row) => ({
        hour: row.hourLabel,
        "Demand (req/s)": row.demandRps,
        "Elastic Capacity": row.elasticAvailableCapacityRps,
        "Fixed Capacity": row.fixedAvailableCapacityRps,
        isSlaBreach: row.isSlaBreach,
      })),
    [hourlyRows]
  );

  const instanceData = useMemo(
    () =>
      hourlyRows.map((row) => ({
        hour: row.hourLabel,
        Required: row.requiredInstances,
        "Elastic Running": row.elasticInstances,
        "Fixed Peak": row.fixedInstances,
      })),
    [hourlyRows]
  );

  const costData = useMemo(
    () => [
      {
        metric: "Compute Only (720 hrs)",
        "Fixed Peak": fixedSummary.monthlyComputeCostInr,
        "Elastic Scaling": elasticSummary.monthlyComputeCostInr,
      },
      {
        metric: "Complete Infra (+ Storage & Egress)",
        "Fixed Peak": fixedSummary.totalInfrastructureCostInr,
        "Elastic Scaling": elasticSummary.totalInfrastructureCostInr,
      },
    ],
    [fixedSummary, elasticSummary]
  );

  return (
    <div className="space-y-6">
      {/* Chart 1: Traffic vs Available Capacity */}
      <section
        aria-labelledby="chart-capacity-heading"
        className="rounded-xl border border-border bg-surface p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3
              id="chart-capacity-heading"
              className="text-sm font-semibold text-foreground"
            >
              1. Traffic vs Available Capacity (24 Hours)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Demand compared against 70% effective capacity ({computeProfile.effectiveCapacityRps}{" "}
              req/s per {computeProfile.name}). Gaps where Demand rises above
              Elastic Capacity are SLA breaches caused by the 1-hour scale-up
              delay.
            </p>
          </div>
        </div>

        <div
          role="img"
          aria-label="24-hour traffic versus available capacity chart"
          className="mt-4 h-72 w-full rounded-lg border border-border bg-surface-subtle/40 p-3 sm:h-80"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={capacityData}
              margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id="cwDemandFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--cw-accent)"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--cw-accent)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--cw-border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="hour"
                tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "var(--cw-border)" }}
                interval={2}
              />
              <YAxis
                tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip
                formatter={(val, name) => [`${String(val)} req/s`, String(name)]}
                labelFormatter={(label) => `Hour ${String(label)}`}
                contentStyle={{
                  backgroundColor: "var(--cw-surface)",
                  borderColor: "var(--cw-border-strong)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--cw-text)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="Demand (req/s)"
                stroke="var(--cw-accent)"
                strokeWidth={2}
                fill="url(#cwDemandFill)"
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="Elastic Capacity"
                stroke="var(--cw-success)"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="Fixed Capacity"
                stroke="var(--cw-warning)"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Charts 2 & 3 side-by-side on large screens */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 2: Instance Scaling */}
        <section
          aria-labelledby="chart-instances-heading"
          className="rounded-xl border border-border bg-surface p-5"
        >
          <h3
            id="chart-instances-heading"
            className="text-sm font-semibold text-foreground"
          >
            2. Instance Scaling (Required vs Running)
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Running instances lag behind Required spikes by 1 hour, while Fixed
            Peak holds maximum count all day.
          </p>

          <div
            role="img"
            aria-label="Instance scaling chart comparing required, elastic running, and fixed peak instances across 24 hours"
            className="mt-4 h-72 w-full rounded-lg border border-border bg-surface-subtle/40 p-3"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={instanceData}
                margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--cw-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="hour"
                  tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--cw-border)" }}
                  interval={3}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip
                  formatter={(val, name) => [
                    `${String(val)} instance(s)`,
                    String(name),
                  ]}
                  labelFormatter={(label) => `Hour ${String(label)}`}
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
                  dataKey="Required"
                  fill="var(--cw-accent)"
                  opacity={0.4}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Line
                  type="stepAfter"
                  dataKey="Elastic Running"
                  stroke="var(--cw-success)"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="Fixed Peak"
                  stroke="var(--cw-warning)"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 3: Monthly Cost Comparison */}
        <section
          aria-labelledby="chart-cost-heading"
          className="rounded-xl border border-border bg-surface p-5"
        >
          <h3
            id="chart-cost-heading"
            className="text-sm font-semibold text-foreground"
          >
            3. Monthly Cost: Fixed vs Elastic (INR)
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Separates compute-only savings (720 hours) from total infrastructure
            spend including storage and egress.
          </p>

          <div
            role="img"
            aria-label="Bar chart comparing fixed peak versus elastic monthly compute and total infrastructure cost"
            className="mt-4 h-72 w-full rounded-lg border border-border bg-surface-subtle/40 p-3"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={costData}
                margin={{ top: 12, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--cw-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="metric"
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
                  width={54}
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
                  dataKey="Fixed Peak"
                  fill="var(--cw-warning)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="Elastic Scaling"
                  fill="var(--cw-success)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
