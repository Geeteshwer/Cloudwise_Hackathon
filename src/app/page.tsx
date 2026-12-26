import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Cpu,
  Gauge,
  GitCompare,
  IndianRupee,
  Layers,
  SlidersHorizontal,
} from "lucide-react";
import { DashboardOverviewClient } from "@/components/dashboard/DashboardOverviewClient";
import { HealthStatusCard } from "@/components/HealthStatusCard";
import {
  formatInr,
  getEffectiveCapacityRps,
  getOnPremiseMonthlyComputeCost,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import { formatDisplayNote } from "@/lib/ui/display-copy";

const RATE_CARD_ROWS = [
  ...RATE_CARD.iaas.map((tier) => ({
    option: tier.name,
    price: `${formatInr(tier.hourlyRateInr)}/hour`,
    capacity: `${tier.capacityRps} req/s (${getEffectiveCapacityRps(tier.capacityRps)} eff.)`,
    model: "IaaS",
    notes: formatDisplayNote(tier.description),
  })),
  {
    option: RATE_CARD.reservedIaas.name,
    price: "40% discount",
    capacity: "Same as selected VM",
    model: "IaaS",
    notes: RATE_CARD.reservedIaas.note,
  },
  {
    option: RATE_CARD.paas.name,
    price: `${formatInr(RATE_CARD.paas.hourlyRateInr)}/hour`,
    capacity: `${RATE_CARD.paas.capacityRps} req/s (${getEffectiveCapacityRps(RATE_CARD.paas.capacityRps)} eff.)`,
    model: "PaaS",
    notes: RATE_CARD.paas.note,
  },
  {
    option: RATE_CARD.saas.name,
    price: `${formatInr(RATE_CARD.saas.monthlyPerUserInr)}/user/month`,
    capacity: RATE_CARD.saas.capacityLabel,
    model: "SaaS",
    notes: RATE_CARD.saas.note,
  },
  {
    option: RATE_CARD.onPremise.name,
    price: `${formatInr(RATE_CARD.onPremise.hardwareCostInr)}/36 mo + ${formatInr(RATE_CARD.onPremise.monthlyUpkeepInr)}/mo`,
    capacity: `${RATE_CARD.onPremise.capacityRps} req/s`,
    model: "On-Prem",
    notes: `≈ ${formatInr(getOnPremiseMonthlyComputeCost(), 2)}/month base compute before storage & egress.`,
  },
  {
    option: RATE_CARD.storage.name,
    price: `${formatInr(RATE_CARD.storage.monthlyPerGbInr)}/GB/month`,
    capacity: "—",
    model: "Add-on",
    notes: RATE_CARD.storage.note,
  },
  {
    option: RATE_CARD.dataTransferOut.name,
    price: `${formatInr(RATE_CARD.dataTransferOut.perGbInr)}/GB`,
    capacity: "—",
    model: "Add-on",
    notes: RATE_CARD.dataTransferOut.note,
  },
];

const FEATURE_CARDS = [
  {
    href: "/estimator",
    title: "Workload Intelligence",
    description:
      "Model users, request rates, storage, egress, and 24-hour traffic curves — or launch from 5 realistic workload profiles.",
    action: "Configure Workload",
    icon: SlidersHorizontal,
    iconBg: "bg-accent-soft text-accent-text",
    tag: "Console",
  },
  {
    href: "/how-we-decide",
    title: "Cloud Architecture Recommendations",
    description:
      "Deterministic rule engine selecting IaaS, PaaS, or SaaS and Public, Private, Hybrid, or Community deployment.",
    action: "Explore Decision Rules",
    icon: BookOpen,
    iconBg: "bg-highlight-soft text-highlight",
    tag: "Rules Engine",
  },
  {
    href: "/costs",
    title: "Cost Optimization",
    description:
      "Compare On-Demand IaaS, Reserved IaaS (-40%), PaaS, SaaS, and On-Premise with compute, storage, and egress splits.",
    action: "Analyze Costs",
    icon: IndianRupee,
    iconBg: "bg-success-soft text-success",
    tag: "5 Models",
  },
  {
    href: "/scaling",
    title: "Elastic Scaling Analysis",
    description:
      "Simulate fixed peak vs elastic compute across 24 hours, quantifying savings, wasted capacity, and SLA lag risk.",
    action: "Open Simulator",
    icon: Activity,
    iconBg: "bg-cyan-soft text-cyan",
    tag: "Observability",
  },
  {
    href: "/compare",
    title: "Scenario Comparison",
    description:
      "Benchmark 2 to 4 saved scenarios side by side, inspect decision leaders, and export a formatted PDF report.",
    action: "Compare Scenarios",
    icon: GitCompare,
    iconBg: "bg-warning-soft text-warning",
    tag: "Decision Matrix",
  },
] as const;

const MODEL_BADGE_STYLES: Record<string, string> = {
  IaaS: "bg-accent-soft text-accent-text",
  PaaS: "bg-highlight-soft text-highlight",
  SaaS: "bg-cyan-soft text-cyan",
  "On-Prem": "bg-warning-soft text-warning",
  "Add-on": "bg-surface-subtle text-muted",
};

export default function DashboardPage() {
  const paramCards = [
    {
      label: "Monthly Billing",
      value: `${SYSTEM_PARAMETERS.monthlyHours} hrs`,
      hint: `${SYSTEM_PARAMETERS.billingDaysPerMonth} days × 24 hours`,
      icon: Clock,
      iconColor: "text-accent-text",
    },
    {
      label: "Target Utilisation",
      value: `${SYSTEM_PARAMETERS.targetUtilisation * 100}%`,
      hint: "Headroom sizing threshold",
      icon: Gauge,
      iconColor: "text-cyan",
    },
    {
      label: "Minimum Instances",
      value: `${SYSTEM_PARAMETERS.minInstances}`,
      hint: "Active baseline floor",
      icon: Layers,
      iconColor: "text-highlight",
    },
    {
      label: "Scale-Up Delay",
      value: `${SYSTEM_PARAMETERS.scaleUpDelayHours} hr`,
      hint: "Provisioning warm-up lag",
      icon: Cpu,
      iconColor: "text-warning",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero section */}
      <section className="cw-hero-surface rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
              <span
                className="h-1.5 w-1.5 rounded-full bg-cyan"
                aria-hidden="true"
              />
              Cloud Infrastructure Intelligence Platform
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Cloud infrastructure, intelligently optimized.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Make smarter infrastructure decisions. Optimize every cloud
              resource. Model workload demand, evaluate deterministic
              architecture recommendations, compare five monthly pricing
              options, and simulate 24-hour elastic scaling from one unified
              workspace.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/estimator"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
            >
              Analyze Workload
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/scenarios"
              className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              Explore Scenarios
            </Link>
          </div>
        </div>
      </section>

      {/* Live Key Metrics & Recent Saved Scenarios */}
      <DashboardOverviewClient rateCardCount={RATE_CARD_ROWS.length} />

      {/* Main workspace feature cards */}
      <section aria-labelledby="workspace-tools-heading">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="workspace-tools-heading"
            className="text-sm font-semibold text-foreground"
          >
            Infrastructure Intelligence Suite
          </h2>
          <span className="text-xs text-muted">
            5 integrated analysis & decision modules
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {FEATURE_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href + item.title}
                href={item.href}
                className="cw-card-interactive group flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.iconBg}`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text group-hover:underline">
                  {item.action}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live backend health status */}
      <HealthStatusCard />

      {/* Simulation Engine Parameters */}
      <section aria-labelledby="system-params-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="system-params-heading"
            className="text-sm font-semibold text-foreground"
          >
            Simulation Engine Parameters
          </h2>
          <span className="font-mono text-xs text-muted">
            Active baseline configuration
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {paramCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="cw-card rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    {card.label}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${card.iconColor}`}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-muted">{card.hint}</p>
              </div>
            );
          })}
        </div>

        <p className="mt-3 overflow-x-auto rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-xs text-muted">
          <strong className="font-semibold text-foreground">
            Instance Sizing Formula:
          </strong>{" "}
          <code className="font-mono text-foreground">
            required = max(1, ceil(requests_per_sec / (instance_capacity × 0.70)))
          </code>
        </p>
      </section>

      {/* Simulation Rate Card table */}
      <section
        aria-labelledby="rate-card-heading"
        className="cw-card overflow-hidden rounded-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div>
            <h2
              id="rate-card-heading"
              className="text-sm font-semibold text-foreground"
            >
              Simulation Rate Card
            </h2>
            <p className="text-xs text-muted">
              Centralized INR (₹) pricing model driving every cost estimate and
              scaling comparison
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-muted">
            {RATE_CARD_ROWS.length} pricing tiers active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-muted">
                <th scope="col" className="px-5 py-3">
                  Option
                </th>
                <th scope="col" className="px-5 py-3">
                  Model
                </th>
                <th scope="col" className="px-5 py-3">
                  Unit Rate
                </th>
                <th scope="col" className="px-5 py-3">
                  Capacity
                </th>
                <th scope="col" className="px-5 py-3">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {RATE_CARD_ROWS.map((row) => (
                <tr
                  key={row.option}
                  className="transition-colors hover:bg-surface-subtle/60"
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-5 py-3.5 font-medium text-foreground"
                  >
                    {row.option}
                  </th>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${MODEL_BADGE_STYLES[row.model] ?? "bg-surface-subtle text-muted"}`}
                    >
                      {row.model}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-medium tabular-nums text-foreground">
                    {row.price}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs tabular-nums text-muted">
                    {row.capacity}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-muted">
                    {row.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
