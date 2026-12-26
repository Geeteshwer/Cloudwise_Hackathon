import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Cloud,
  Database,
  Globe,
  IndianRupee,
  Server,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

const CAPABILITIES = [
  {
    title: "Workload Analysis",
    description:
      "Configure user counts, average and peak request rates, storage footprints, outbound transfer, and custom 24-hour traffic profiles.",
    icon: SlidersHorizontal,
    iconBg: "bg-accent-soft text-accent-text",
  },
  {
    title: "Cloud Architecture Recommendations",
    description:
      "Deterministic, priority-ordered rules recommend IaaS, PaaS, or SaaS alongside Public, Private, Hybrid, or Community deployment.",
    icon: BookOpen,
    iconBg: "bg-highlight-soft text-highlight",
  },
  {
    title: "Infrastructure Cost Modeling",
    description:
      "Compare On-Demand IaaS, Reserved IaaS (-40%), PaaS, SaaS, and On-Premise totals with compute, storage, and egress separated cleanly.",
    icon: IndianRupee,
    iconBg: "bg-success-soft text-success",
  },
  {
    title: "Elastic Scaling Simulation",
    description:
      "Replay a 24-hour demand curve with a 1-hour scale-up delay to quantify cost savings, idle capacity waste, and SLA breach hours.",
    icon: Activity,
    iconBg: "bg-cyan-soft text-cyan",
  },
  {
    title: "Scenario Persistence & Comparison",
    description:
      "Save full workload snapshots in PostgreSQL, share public UUID report links, benchmark 2–4 scenarios, and export formatted PDFs.",
    icon: Bookmark,
    iconBg: "bg-warning-soft text-warning",
  },
  {
    title: "Transparent Decision-Making",
    description:
      "Every rule ID, precedence conflict, capacity formula, and pricing assumption is visible and auditable — never a black-box guess.",
    icon: ShieldCheck,
    iconBg: "bg-accent-soft text-accent-text",
  },
] as const;

const STACK_ROWS = [
  {
    layer: "Application Framework",
    tool: "Next.js App Router, React, TypeScript & Tailwind CSS",
    model: "Modern Full-Stack Web",
    status: "Production",
    icon: Globe,
  },
  {
    layer: "Compute & APIs",
    tool: "Next.js Route Handlers (Stateless Serverless Functions)",
    model: "Serverless APIs",
    status: "Auto-scaling",
    icon: Server,
  },
  {
    layer: "Database & ORM",
    tool: "Neon PostgreSQL with Drizzle ORM (Parameterized SQL)",
    model: "Managed Postgres",
    status: "Persistent",
    icon: Database,
  },
  {
    layer: "Visualization & Export",
    tool: "Recharts Interactive Charts & Client-Side jsPDF Reports",
    model: "Analytics & Reporting",
    status: "Zero-latency",
    icon: Cloud,
  },
] as const;

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <section className="cw-hero-surface rounded-2xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
          About CloudWise
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          CloudWise — Cloud Infrastructure Intelligence & Cost Optimization
          Platform
        </h2>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          Make smarter infrastructure decisions. Optimize every cloud resource.
          CloudWise helps engineering teams, founders, and architects compare
          cloud service models, forecast monthly expenditure, simulate elastic
          scaling trade-offs, and document architecture decisions with full
          transparency.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/estimator"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Analyze Workload
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/how-we-decide"
            className="inline-flex items-center rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
          >
            How Decisions Work
          </Link>
        </div>
      </section>

      <section aria-labelledby="about-capabilities-heading">
        <h2
          id="about-capabilities-heading"
          className="mb-3 text-sm font-semibold text-foreground"
        >
          Platform Capabilities
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="cw-card rounded-xl p-5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.iconBg}`}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h3 className="mt-3.5 text-sm font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="cw-card rounded-xl p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">
          Pricing & Simulation Methodology
        </h2>
        <p className="mt-2 max-w-3xl text-xs leading-relaxed text-muted">
          All cost calculations use a configurable simulation rate card
          denominated in INR (₹) rather than live provider billing APIs from
          AWS, Azure, or Google Cloud. Every option evaluates the same workload
          inputs under consistent monthly hours (720 hours), target utilisation
          (70%), minimum instance floor (1), and scale-up warm-up delay (1 hour)
          so comparisons remain apples-to-apples and fully reproducible.
        </p>
      </section>

      <section className="cw-card overflow-hidden rounded-xl">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold text-foreground">
            Platform Architecture
          </h2>
          <p className="text-xs text-muted">
            Built on modern serverless, type-safe, and observable cloud
            primitives.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-y-0">
          {STACK_ROWS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.layer}
                className="flex items-start gap-3.5 border-border p-5 md:odd:border-r md:border-b last:border-b-0"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.layer}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{item.tool}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    {item.model}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
