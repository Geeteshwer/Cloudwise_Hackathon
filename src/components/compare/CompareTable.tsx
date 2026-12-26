"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { formatInr } from "@/config/rate-card";
import type {
  ScenarioComparisonReport,
  ScenarioComparisonSummary,
} from "@/types/compare";

interface CompareTableProps {
  report: ScenarioComparisonReport;
}

interface TableRow {
  readonly label: string;
  readonly render: (s: ScenarioComparisonSummary) => string;
  readonly isBest?: (s: ScenarioComparisonSummary) => boolean;
}

interface TableGroup {
  readonly heading: string;
  readonly rows: readonly TableRow[];
}

const isLowest = (val: number | null, min: number | null): boolean =>
  val !== null && min !== null && Math.abs(val - min) < 0.005;

const fmtNum = (val: number | null, unit = ""): string =>
  val === null || !Number.isFinite(val)
    ? "N/A"
    : `${val.toLocaleString("en-IN")}${unit}`;

const fmtMoney = (val: number | null, suffix = ""): string =>
  val === null || !Number.isFinite(val) ? "N/A" : `${formatInr(val, 2)}${suffix}`;

/**
 * Side-by-side comparison table: scenarios as columns, metrics as rows.
 * Highlights lowest cost and lowest SLA breach hours cleanly with neutral styling.
 */
export function CompareTable({ report }: CompareTableProps) {
  const { scenarios, lowestRowValues } = report;

  const groups: readonly TableGroup[] = [
    {
      heading: "A. Workload Information",
      rows: [
        { label: "Project Name", render: (s) => s.projectName },
        { label: "Workload Type", render: (s) => s.workloadType },
        { label: "Users", render: (s) => fmtNum(s.users) },
        { label: "Average RPS", render: (s) => fmtNum(s.avgRps, " req/s") },
        { label: "Peak RPS", render: (s) => fmtNum(s.peakRps, " req/s") },
        { label: "Storage", render: (s) => fmtNum(s.storageGb, " GB") },
        {
          label: "Monthly Data Transfer",
          render: (s) => fmtNum(s.dataTransferGb, " GB"),
        },
      ],
    },
    {
      heading: "B. Cloud Recommendations",
      rows: [
        {
          label: "Service Model",
          render: (s) =>
            s.serviceModel
              ? `${s.serviceModel}${s.serviceRuleId ? ` (Rule ${s.serviceRuleId})` : ""}`
              : "N/A",
        },
        {
          label: "Deployment Model",
          render: (s) =>
            s.deploymentModel
              ? `${s.deploymentModel}${s.deploymentRuleId ? ` (Rule ${s.deploymentRuleId})` : ""}`
              : "N/A",
        },
        {
          label: "Application Approach",
          render: (s) => s.applicationApproach ?? "N/A",
        },
        {
          label: "Warnings / Notes",
          render: (s) =>
            s.warningCount > 0 ? `${s.warningCount} note(s)` : "None",
        },
      ],
    },
    {
      heading: "C. Monthly Cost Comparison (Phase 4 Outputs)",
      rows: [
        {
          label: "On-Demand IaaS",
          render: (s) => fmtMoney(s.iaasOnDemandMonthly, "/mo"),
          isBest: (s) =>
            isLowest(s.iaasOnDemandMonthly, lowestRowValues.iaasOnDemandMonthly),
        },
        {
          label: "Reserved IaaS (-40%)",
          render: (s) => fmtMoney(s.iaasReservedMonthly, "/mo"),
          isBest: (s) =>
            isLowest(s.iaasReservedMonthly, lowestRowValues.iaasReservedMonthly),
        },
        {
          label: "PaaS (Fixed Peak)",
          render: (s) => fmtMoney(s.paasMonthly, "/mo"),
          isBest: (s) => isLowest(s.paasMonthly, lowestRowValues.paasMonthly),
        },
        {
          label: "SaaS (Per User)",
          render: (s) => fmtMoney(s.saasMonthly, "/mo"),
          isBest: (s) => isLowest(s.saasMonthly, lowestRowValues.saasMonthly),
        },
        {
          label: "On-Premise (Amortised)",
          render: (s) => fmtMoney(s.onPremiseMonthly, "/mo"),
          isBest: (s) =>
            isLowest(s.onPremiseMonthly, lowestRowValues.onPremiseMonthly),
        },
        {
          label: "Cheapest Option",
          render: (s) =>
            s.cheapestOptionLabel && s.cheapestOptionMonthly !== null
              ? `${s.cheapestOptionLabel} (${formatInr(s.cheapestOptionMonthly, 2)}/mo)`
              : "N/A",
          isBest: (s) =>
            isLowest(
              s.cheapestOptionMonthly,
              lowestRowValues.cheapestOptionMonthly
            ),
        },
        {
          label: "Cost Per User (Cheapest)",
          render: (s) => fmtMoney(s.costPerUserInr, "/user/mo"),
          isBest: (s) =>
            isLowest(s.costPerUserInr, lowestRowValues.costPerUserInr),
        },
        {
          label: "Savings vs Most Expensive",
          render: (s) =>
            s.savingsVsMostExpensiveInr !== null
              ? `${formatInr(s.savingsVsMostExpensiveInr, 2)} (${s.savingsVsMostExpensivePct ?? 0}%)`
              : "N/A",
        },
      ],
    },
    {
      heading: "D. Elastic Scaling Comparison (Phase 5 Outputs)",
      rows: [
        {
          label: "Compute Profile",
          render: (s) => s.computeProfileName ?? "N/A",
        },
        {
          label: "Fixed Compute Cost",
          render: (s) => fmtMoney(s.fixedComputeMonthly, "/mo"),
          isBest: (s) =>
            isLowest(s.fixedComputeMonthly, lowestRowValues.fixedComputeMonthly),
        },
        {
          label: "Elastic Compute Cost",
          render: (s) => fmtMoney(s.elasticComputeMonthly, "/mo"),
          isBest: (s) =>
            isLowest(
              s.elasticComputeMonthly,
              lowestRowValues.elasticComputeMonthly
            ),
        },
        {
          label: "Monthly Scaling Savings",
          render: (s) =>
            s.scalingSavingsMonthly !== null
              ? `${formatInr(s.scalingSavingsMonthly, 2)} (${s.scalingSavingsPct ?? 0}%)`
              : "N/A",
        },
        {
          label: "SLA Breach Hours (per 24h)",
          render: (s) => fmtNum(s.slaBreachHours, " hrs"),
          isBest: (s) =>
            isLowest(s.slaBreachHours, lowestRowValues.slaBreachHours),
        },
        {
          label: "Unmet Request Capacity",
          render: (s) => fmtNum(s.unmetCapacityRps, " req/s"),
          isBest: (s) =>
            isLowest(s.unmetCapacityRps, lowestRowValues.unmetCapacityRps),
        },
        {
          label: "Avg Utilisation (Elastic)",
          render: (s) => fmtNum(s.elasticUtilisationPct, "%"),
        },
        {
          label: "Wasted Capacity (Elastic)",
          render: (s) => fmtNum(s.elasticWastePct, "%"),
        },
      ],
    },
  ];

  return (
    <section
      aria-labelledby="compare-matrix-heading"
      className="overflow-hidden rounded-xl border border-border bg-surface"
    >
      <div className="border-b border-border px-5 py-4">
        <h3
          id="compare-matrix-heading"
          className="text-sm font-semibold text-foreground"
        >
          Side-by-Side Comparison Matrix
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Highlighted cells mark the lowest cost or fewest SLA breaches across
          the selected scenarios. Missing optional metrics appear as N/A.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-surface-subtle">
              <th
                scope="col"
                className="sticky start-0 z-10 w-52 bg-surface-subtle px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted sm:w-56 sm:px-5"
              >
                Metric
              </th>
              {scenarios.map((s) => (
                <th
                  key={s.id}
                  scope="col"
                  className="px-5 py-3.5 align-top font-semibold text-foreground"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-sm">{s.title}</span>
                    <Link
                      href={`/scenario/${s.id}`}
                      className="inline-flex w-fit items-center gap-1 text-[11px] font-medium text-accent-text hover:underline"
                    >
                      Open Scenario
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {groups.map((group) => (
              <GroupRows
                key={group.heading}
                group={group}
                scenarios={scenarios}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function GroupRows({
  group,
  scenarios,
}: {
  group: TableGroup;
  scenarios: readonly ScenarioComparisonSummary[];
}) {
  return (
    <>
      <tr className="bg-surface-subtle/70">
        <th
          colSpan={scenarios.length + 1}
          scope="colgroup"
          className="px-5 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted"
        >
          {group.heading}
        </th>
      </tr>
      {group.rows.map((row) => (
        <tr key={row.label} className="hover:bg-surface-subtle/40">
          <th
            scope="row"
            className="sticky start-0 z-10 bg-surface px-4 py-3 font-medium text-foreground sm:px-5"
          >
            {row.label}
          </th>
          {scenarios.map((s) => {
            const best = row.isBest?.(s) ?? false;
            const text = row.render(s);
            return (
              <td
                key={`${row.label}-${s.id}`}
                className={`px-5 py-3 font-mono tabular-nums ${
                  best
                    ? "bg-success-soft/45 font-semibold text-success"
                    : text === "N/A"
                      ? "text-muted italic"
                      : "text-foreground"
                }`}
              >
                {text}
                {best && (
                  <span className="ms-1.5 rounded bg-success-soft px-1.5 py-0.5 font-sans text-[10px] font-semibold text-success">
                    Lowest
                  </span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
