import { CheckCircle2, Cloud, Database, Globe, Server } from "lucide-react";
import { APP_INFO } from "@/config/app";
import { STUDENT_VARIANT } from "@/config/variant";

const STACK_ROWS = [
  {
    layer: "Frontend & UI",
    tool: "Next.js (App Router), TypeScript, Tailwind CSS",
    model: "PaaS / Hosting",
    cost: "₹0 (Free tier)",
    icon: Globe,
  },
  {
    layer: "Backend APIs",
    tool: "Next.js Route Handlers (Serverless Functions)",
    model: "FaaS / Serverless",
    cost: "₹0 (Free tier)",
    icon: Server,
  },
  {
    layer: "Cloud Database",
    tool: "Neon PostgreSQL + Drizzle ORM (Phase 6)",
    model: "DBaaS (Managed PaaS)",
    cost: "₹0 (Free tier)",
    icon: Database,
  },
  {
    layer: "Deployment & VCS",
    tool: "Vercel Hobby + GitHub",
    model: "PaaS / SaaS",
    cost: "₹0 (Free tier)",
    icon: Cloud,
  },
];

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-text">
          {APP_INFO.problemTitle}
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          About {APP_INFO.name}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          {APP_INFO.shortOverview} Built as a zero-cost, cloud-deployed SaaS
          application for the {APP_INFO.institution} Cloud Computing Hackathon.
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
            <dt className="text-xs text-muted">Department</dt>
            <dd className="mt-1 font-medium text-foreground">
              {APP_INFO.department}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
            <dt className="text-xs text-muted">Problem Statement</dt>
            <dd className="mt-1 font-mono font-medium text-foreground">
              #{APP_INFO.problemNumber}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
            <dt className="text-xs text-muted">Roll Number Suffix</dt>
            <dd className="mt-1 font-mono font-medium text-foreground">
              {STUDENT_VARIANT.rollNumberSuffix} (
              {STUDENT_VARIANT.isMapped ? "mapped" : "awaiting mapping"})
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
            <dt className="text-xs text-muted">Submission Deadline</dt>
            <dd className="mt-1 font-medium text-foreground">
              {APP_INFO.submissionDeadline}
            </dd>
          </div>
        </dl>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold text-foreground">
            Approved Zero-Cost Cloud Stack
          </h2>
          <p className="text-xs text-muted">
            No paid APIs, no credit-card-required services, and no hardcoded
            secrets.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-y-0">
          {STACK_ROWS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.layer}
                className="flex items-start gap-3.5 p-5 md:odd:border-r md:border-b md:border-border last:border-b-0"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.layer}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {item.cost}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{item.tool}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    Service model: {item.model}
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
