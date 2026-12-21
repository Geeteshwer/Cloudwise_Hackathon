/**
 * Application metadata, navigation structure, and 10-phase roadmap.
 */

export const APP_INFO = {
  name: "CloudWise",
  tagline: "Cloud Service Model & Cost Advisor",
  shortOverview:
    "Recommends cloud models, compares ABES rate-card costs, and simulates 24-hour elastic scaling.",
  institution: "ABES Engineering College",
  department: "B.Tech CSE-DS (2nd Year)",
  problemNumber: 2,
  problemTitle: "Problem Statement 2 — Cloud Service Model & Cost Advisor",
  rollNumberSuffix: "64",
  submissionDeadline: "27 December 2026",
  version: "0.1.0",
} as const;

export interface NavItem {
  readonly label: string;
  readonly href: string;
  readonly phase: number;
  readonly icon:
    | "layout-dashboard"
    | "sliders-horizontal"
    | "indian-rupee"
    | "activity"
    | "bookmark"
    | "git-compare"
    | "book-open"
    | "info";
  readonly status: "ready" | "upcoming";
}

/**
 * Primary navigation covering all required CloudWise sections.
 * Note: /scenario/[id] is a dynamic detail page opened from Saved Scenarios.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    phase: 1,
    icon: "layout-dashboard",
    status: "ready",
  },
  {
    label: "Workload Estimator",
    href: "/estimator",
    phase: 2,
    icon: "sliders-horizontal",
    status: "upcoming",
  },
  {
    label: "Cost Comparison",
    href: "/costs",
    phase: 4,
    icon: "indian-rupee",
    status: "upcoming",
  },
  {
    label: "Elastic Scaling",
    href: "/scaling",
    phase: 5,
    icon: "activity",
    status: "upcoming",
  },
  {
    label: "Saved Scenarios",
    href: "/scenarios",
    phase: 6,
    icon: "bookmark",
    status: "upcoming",
  },
  {
    label: "Compare Scenarios",
    href: "/compare",
    phase: 7,
    icon: "git-compare",
    status: "upcoming",
  },
  {
    label: "How We Decide",
    href: "/how-we-decide",
    phase: 3,
    icon: "book-open",
    status: "upcoming",
  },
  {
    label: "About Project",
    href: "/about",
    phase: 1,
    icon: "info",
    status: "ready",
  },
] as const;

export interface BuildPhase {
  readonly phase: number;
  readonly title: string;
  readonly status: "done" | "next" | "planned";
  readonly summary: string;
}

export const BUILD_PHASES: readonly BuildPhase[] = [
  {
    phase: 1,
    title: "Project setup & dashboard",
    status: "done",
    summary: "Next.js App Router, Tailwind CSS, ABES rate card config, variant isolation, /api/health, and light/dark UI.",
  },
  {
    phase: 2,
    title: "Workload form & validation",
    status: "next",
    summary: "Interactive form, templates (College ERP, Food Delivery, E-commerce, Student Portal), and 24-hour traffic input.",
  },
  {
    phase: 3,
    title: "Recommendation engine",
    status: "planned",
    summary: "Rule-based IaaS/PaaS/SaaS and Public/Private/Hybrid/Community advisor with /how-we-decide documentation.",
  },
  {
    phase: 4,
    title: "Cost calculation engine",
    status: "planned",
    summary: "5-way monthly cost breakdown (compute, storage, egress) and /api/estimate backend API.",
  },
  {
    phase: 5,
    title: "Elastic scaling simulator",
    status: "planned",
    summary: "24-hour simulator with 1-hour scale-up delay, waste %, savings, SLA breaches, and Recharts visualizations.",
  },
  {
    phase: 6,
    title: "Neon database & scenarios",
    status: "planned",
    summary: "Neon PostgreSQL + Drizzle ORM persistence, save/list APIs, and shareable /scenario/[id] URLs.",
  },
  {
    phase: 7,
    title: "Scenario comparison",
    status: "planned",
    summary: "Side-by-side comparison of any two saved scenarios across models, costs, and SLA metrics.",
  },
  {
    phase: 8,
    title: "Bonus features",
    status: "planned",
    summary: "On-premise break-even chart and mixed Reserved + On-Demand IaaS optimisation plan.",
  },
  {
    phase: 9,
    title: "Testing & bug fixing",
    status: "planned",
    summary: "Automated unit tests for pricing, scaling, and rules plus end-to-end validation.",
  },
  {
    phase: 10,
    title: "Vercel deployment & docs",
    status: "planned",
    summary: "Zero-cost production deployment, README, architecture diagram, checklist, and demo script.",
  },
] as const;
