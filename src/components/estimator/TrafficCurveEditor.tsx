"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, RotateCcw } from "lucide-react";
import {
  computeTrafficStats,
  formatHourLabel,
} from "@/lib/templates/workload-templates";

interface TrafficCurveEditorProps {
  values: string[];
  errors: Array<string | null>;
  touchedHours: boolean[];
  summaryError?: string;
  templateName: string;
  onHourChange: (hour: number, rawValue: string) => void;
  onHourBlur: (hour: number) => void;
  onResetCurve: () => void;
}

interface ChartPoint {
  hourLabel: string;
  rps: number;
}

/**
 * Interactive 24-hour traffic curve editor powered directly by form state.
 * - Renders a live Recharts AreaChart reflecting every valid hourly value.
 * - Displays actual peak, peak hour, minimum, and average req/s from the curve.
 * - Allows editing hours 00:00 through 23:00 individually with validation.
 */
export function TrafficCurveEditor({
  values,
  errors,
  touchedHours,
  summaryError,
  templateName,
  onHourChange,
  onHourBlur,
  onResetCurve,
}: TrafficCurveEditorProps) {
  const { chartData, stats, invalidCount } = useMemo(() => {
    const numericValues: number[] = [];
    const points: ChartPoint[] = [];
    let invalid = 0;

    for (let hour = 0; hour < 24; hour += 1) {
      const raw = values[hour] ?? "";
      const parsed = raw.trim() === "" ? NaN : Number(raw);
      const isValid = Number.isFinite(parsed) && parsed >= 0;
      const safeValue = isValid ? parsed : 0;

      if (!isValid) invalid += 1;
      numericValues.push(safeValue);
      points.push({
        hourLabel: formatHourLabel(hour),
        rps: safeValue,
      });
    }

    return {
      chartData: points,
      stats: computeTrafficStats(numericValues),
      invalidCount: invalid,
    };
  }, [values]);

  return (
    <section
      aria-labelledby="traffic-curve-heading"
      className="cw-card rounded-xl p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="traffic-curve-heading"
            className="text-sm font-semibold text-foreground"
          >
            3. 24-Hour Traffic Curve Editor
          </h3>
          <p className="mt-1 text-xs text-muted">
            Edit hourly requests per second (00:00 to 23:00). Average and peak
            request rates stay synced automatically as you adjust the curve.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetCurve}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Curve to {templateName}
        </button>
      </div>

      {/* Live derived stats from actual curve values */}
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-surface-subtle p-3">
          <dt className="text-[11px] font-medium text-muted">Curve Peak</dt>
          <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-foreground">
            {stats.peakRps} req/s
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-surface-subtle p-3">
          <dt className="text-[11px] font-medium text-muted">Peak Hour</dt>
          <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-foreground">
            {formatHourLabel(stats.peakHour)}
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-surface-subtle p-3">
          <dt className="text-[11px] font-medium text-muted">Curve Average</dt>
          <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-foreground">
            {stats.averageRps} req/s
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-surface-subtle p-3">
          <dt className="text-[11px] font-medium text-muted">Curve Minimum</dt>
          <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-foreground">
            {stats.minRps} req/s
          </dd>
        </div>
      </dl>

      {invalidCount > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-warning/35 bg-warning-soft px-3 py-2 text-xs text-warning">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {invalidCount} {invalidCount === 1 ? "hour has" : "hours have"} an
            empty or invalid value (temporarily plotted as 0 until fixed).
          </span>
        </div>
      )}

      {summaryError && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-lg border border-danger/35 bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{summaryError}</span>
        </div>
      )}

      {/* Live Recharts visualization */}
      <div
        role="img"
        aria-label="24-hour traffic curve chart showing requests per second from 00:00 to 23:00"
        className="mt-4 h-64 w-full rounded-lg border border-border bg-surface-subtle/40 p-3 sm:h-72"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
          >
            <defs>
              <linearGradient id="cwTrafficFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--cw-chart-blue)"
                  stopOpacity={0.32}
                />
                <stop
                  offset="95%"
                  stopColor="var(--cw-chart-cyan)"
                  stopOpacity={0.03}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="var(--cw-border)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="hourLabel"
              tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "var(--cw-border)" }}
              interval={2}
            />
            <YAxis
              tick={{ fill: "var(--cw-text-muted)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              formatter={(val) => [`${String(val)} req/s`, "Traffic"]}
              labelFormatter={(label) => `Hour ${String(label)}`}
              contentStyle={{
                backgroundColor: "var(--cw-surface)",
                borderColor: "var(--cw-border-strong)",
                borderRadius: "8px",
                fontSize: "12px",
                color: "var(--cw-text)",
              }}
              itemStyle={{ color: "var(--cw-accent-text)", fontWeight: 600 }}
              labelStyle={{ color: "var(--cw-text-muted)", marginBottom: "2px" }}
            />
            <ReferenceLine
              y={stats.averageRps}
              stroke="var(--cw-chart-amber)"
              strokeDasharray="4 4"
              label={{
                value: `Avg ${stats.averageRps}`,
                position: "insideTopRight",
                fill: "var(--cw-chart-amber)",
                fontSize: 11,
              }}
            />
            <Area
              type="monotone"
              dataKey="rps"
              stroke="var(--cw-chart-blue)"
              strokeWidth={2.5}
              fill="url(#cwTrafficFill)"
              isAnimationActive={false}
              activeDot={{ r: 4.5, strokeWidth: 0, fill: "var(--cw-chart-cyan)" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Editable 24-hour grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 24 }, (_, hour) => {
          const inputId = `traffic-hour-${hour}`;
          const errorId = `traffic-hour-error-${hour}`;
          const showError = touchedHours[hour] && Boolean(errors[hour]);
          const isPeak =
            stats.peakRps > 0 &&
            hour === stats.peakHour &&
            !showError &&
            Number(values[hour]) === stats.peakRps;

          return (
            <div key={hour} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-1">
                <label
                  htmlFor={inputId}
                  className="font-mono text-xs font-medium text-muted"
                >
                  {formatHourLabel(hour)}
                </label>
                {isPeak && (
                  <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent-text">
                    Peak
                  </span>
                )}
              </div>
              <input
                id={inputId}
                name={`hourlyTraffic[${hour}]`}
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={values[hour] ?? ""}
                onChange={(e) => onHourChange(hour, e.target.value)}
                onBlur={() => onHourBlur(hour)}
                aria-invalid={showError ? "true" : "false"}
                aria-describedby={showError ? errorId : undefined}
                className={`w-full rounded-lg border bg-surface px-2.5 py-2 font-mono text-base tabular-nums text-foreground transition-colors sm:text-sm ${
                  showError
                    ? "border-danger bg-danger-soft/40"
                    : isPeak
                      ? "border-accent"
                      : "border-border-strong focus:border-accent"
                }`}
              />
              {showError && (
                <p
                  id={errorId}
                  className="flex items-start gap-1 text-[11px] leading-tight text-danger"
                >
                  <AlertCircle
                    className="mt-0.5 h-3 w-3 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errors[hour]}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
