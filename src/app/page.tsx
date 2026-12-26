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
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { DashboardOverviewClient } from "@/components/dashboard/DashboardOverviewClient";
import { HealthStatusCard } from "@/components/HealthStatusCard";
import { APP_INFO } from "@/config/app";
import {
  formatInr,
  getEffectiveCapacityRps,
  getOnPremiseMonthlyComputeCost,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import { STUDENT_VARIANT } from "@/config/variant";

const RATE_CARD_ROWS = [
  ...RATE_CARD.iaas.map((tier) => ({
    option: tier.name,
    price: `${formatInr(tier.hourlyRateInr)}/hour`,
    capacity: `${tier.capacityRps} req/s (${getEffectiveCapacityRps(tier.capacityRps)} eff.)`,
    model: "IaaS",
    notes: tier.description,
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

const QUICK_WORKFLOWS = [
  {
    href: "/estimator",
    title: "Workload Estimator",
    description:
      "Enter users, storage, egress, and a 24-hour traffic curve — or start from 5 realistic templates.",
    action: "Configure Workload",
    icon: SlidersHorizontal,
  },
  {
    href: "/costs",
    title: "Cost Comparison",
    description:
      "Compare On-Demand IaaS, Reserved IaaS (-40%), PaaS, SaaS, and On-Premise totals with full breakdowns.",
    action: "Compare Costs",
    icon: IndianRupee,
  },
  {
    href: "/scaling",
    title: "Elastic Scaling Simulator",
    description:
      "Measure fixed peak vs elastic compute savings, wasted capacity, and SLA breaches with 1-hour scale-up lag.",
    action: "Run Simulation",
    icon: Activity,
  },
  {
    href: "/compare",
    title: "Scenario Comparison",
    description:
      "Load 2 to 4 saved scenarios from Neon PostgreSQL, inspect trade-offs, and export a PDF report.",
    action: "Compare Saved",
    icon: GitCompare,
  },
] as const;

const CAPABILITY_PILLARS = [
  {
    title: "Deterministic Architecture Advice",
    description:
      "Rule-based selection of IaaS, PaaS, or SaaS and Public, Private, Hybrid, or Community deployment with full precedence explanations.",
    href: "/how-we-decide",
    linkLabel: "Read decision rules",
    icon: BookOpen,
  },
  {
    title: "Transparent Academic Rate Card",
    description:
      "Every calculation reads directly from one central ABES rate-card config (INR) — never real AWS, Azure, or GCP billing APIs.",
    href: "/costs",
    linkLabel: "Inspect cost engine",
    icon: IndianRupee,
  },
  {
    title: "Persistent & Shareable Scenarios",
    description:
      "Save complete workload snapshots in Neon PostgreSQL and open them on any browser via public UUID links (/scenario/[id]).",
    href: "/scenarios",
    linkLabel: "Browse saved scenarios",
    icon: Bookmark,
  },
] as const;

export default function DashboardPage() {
  const paramCards = [
    {
      label: "Monthly Billing",
      value: `${SYSTEM_PARAMETERS.monthlyHours} hrs`,
      hint: `${SYSTEM_PARAMETERS.billingDaysPerMonth} days × 24 hours`,
      icon: Clock,
    },
    {
      label: "Target Utilisation",
      value: `${SYSTEM_PARAMETERS.targetUtilisation * 100}%`,
      hint: "Sizing headroom buffer",
      icon: Gauge,
    },
    {
      label: "Minimum Instances",
      value: `${SYSTEM_PARAMETERS.minInstances}`,
      hint: "Floor for all scaling hours",
      icon: Layers,
    },
    {
      label: "Scale-Up Delay",
      value: `${SYSTEM_PARAMETERS.scaleUpDelayHours} hr`,
      hint: "Warm-up lag before serving",
      icon: Cpu,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero section */}
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
              {APP_INFO.institution} · Problem Statement {APP_INFO.problemNumber}
            </div>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Cloud service model, cost & elastic scaling advisor for startups.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">
              Built for startup teams, students, and cloud learners to model
              workloads honestly: get rule-based architecture recommendations,
              compare five monthly infrastructure options on the official ABES
              rate card, simulate 24-hour elastic scaling, save scenarios to
              Neon PostgreSQL, and export comparison PDFs.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/estimator"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Open Workload Estimator
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
            >
              <GitCompare className="h-4 w-4" aria-hidden="true" />
              Compare Scenarios
            </Link>
          </div>
        </div>
      </section>

      {/* Quick access workflow cards */}
      <section aria-labelledby="quick-access-heading">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2
            id="quick-access-heading"
            className="text-sm font-semibold text-foreground"
          >
            Core Workflow
          </h2>
          <span className="text-xs text-muted">
            Jump straight to any tool
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_WORKFLOWS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/60 hover:bg-surface-subtle/50"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-text group-hover:underline">
                  {item.action}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live Neon PostgreSQL saved scenarios snapshot */}
      <DashboardOverviewClient />

      {/* Product capabilities overview */}
      <section aria-labelledby="capabilities-heading">
        <h2
          id="capabilities-heading"
          className="mb-3 text-sm font-semibold text-foreground"
        >
          How {APP_INFO.name} Helps You Decide
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {CAPABILITY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5"
              >
                <div>
                  <div className="flex items-center gap-2 text-foreground">
                    <Icon
                      className="h-4 w-4 shrink-0 text-accent-text"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold">{pillar.title}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {pillar.description}
                  </p>
                </div>
                <Link
                  href={pillar.href}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
                >
                  {pillar.linkLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* Live backend health card */}
      <HealthStatusCard />

      {/* Personal variant status notice */}
      {!STUDENT_VARIANT.isMapped && (
        <section
          aria-label="Personal variant status"
          className="flex flex-col gap-2 rounded-xl border border-warning/35 bg-warning-soft p-4 sm:flex-row sm:items-start sm:gap-3"
        >
          <ShieldAlert
            className="h-5 w-5 shrink-0 text-warning sm:mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-semibold text-foreground">
              Personal Variant (Roll suffix {STUDENT_VARIANT.rollNumberSuffix}):{" "}
              {STUDENT_VARIANT.statusLabel}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {STUDENT_VARIANT.note} Once you share the official variant table,
              only{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                src/config/variant.ts
              </code>{" "}
              needs to be updated.
            </p>
          </div>
        </section>
      )}

      {/* System parameters */}
      <section aria-labelledby="system-params-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="system-params-heading"
            className="text-sm font-semibold text-foreground"
          >
            Official System Parameters
          </h2>
          <span className="font-mono text-xs text-muted">
            src/config/rate-card.ts
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {paramCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-border bg-surface p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    {card.label}
                  </span>
                  <Icon
                    className="h-4 w-4 text-accent-text"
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
          <strong className="font-medium text-foreground">
            Instance Sizing Formula:
          </strong>{" "}
          <code className="font-mono text-foreground">
            required = max(1, ceil(requests_per_sec / (instance_capacity × 0.70)))
          </code>
        </p>
      </section>

      {/* Official ABES Cloud Rate Card table */}
      <section
        aria-labelledby="rate-card-heading"
        className="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div>
            <h2
              id="rate-card-heading"
              className="text-sm font-semibold text-foreground"
            >
              Official ABES Cloud Rate Card
            </h2>
            <p className="text-xs text-muted">
              Fictional academic pricing in INR (₹) used across all calculations
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-muted">
            9 entries loaded from config
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium uppercase tracking-wider text-muted">
                <th scope="col" className="px-5 py-3">
                  Option
                </th>
                <th scope="col" className="px-5 py-3">
                  Type
                </th>
                <th scope="col" className="px-5 py-3">
                  Price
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
                    <span className="inline-flex rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-xs font-medium text-muted">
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
