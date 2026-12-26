"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bookmark,
  BookOpen,
  Compass,
  GitCompare,
  IndianRupee,
  Info,
  LayoutDashboard,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

interface SidebarNavItem {
  readonly label: string;
  readonly href: string;
  readonly icon: React.ComponentType<{ className?: string }>;
}

interface SidebarNavGroup {
  readonly heading: string;
  readonly items: readonly SidebarNavItem[];
}

const NAV_GROUPS: readonly SidebarNavGroup[] = [
  {
    heading: "Overview",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
    ],
  },
  {
    heading: "Infrastructure Intelligence",
    items: [
      { label: "Workload Estimator", href: "/estimator", icon: SlidersHorizontal },
      { label: "Cloud Recommendations", href: "/how-we-decide", icon: Compass },
      { label: "Cost Analysis", href: "/costs", icon: IndianRupee },
      { label: "Scaling Simulator", href: "/scaling", icon: Activity },
    ],
  },
  {
    heading: "Workspace",
    items: [
      { label: "Saved Scenarios", href: "/scenarios", icon: Bookmark },
      { label: "Compare Scenarios", href: "/compare", icon: GitCompare },
    ],
  },
  {
    heading: "Resources",
    items: [
      { label: "About CloudWise", href: "/about", icon: Info },
      { label: "How Decisions Work", href: "/how-we-decide", icon: BookOpen },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/estimator": "Workload Estimator",
  "/costs": "Cost Analysis",
  "/scaling": "Scaling Simulator",
  "/scenarios": "Saved Scenarios",
  "/compare": "Compare Scenarios",
  "/how-we-decide": "How Decisions Work",
  "/about": "About CloudWise",
};

function BrandLogoMark() {
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-cyan text-white shadow-sm"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        <path d="M9 13h2l1.5-3 1.5 5 1.5-2H17" />
      </svg>
    </div>
  );
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar">
      {/* Brand header */}
      <Link
        href="/"
        onClick={onNavigate}
        className="flex h-16 items-center gap-3 border-b border-border px-5 transition-colors hover:bg-surface-subtle/50"
      >
        <BrandLogoMark />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-foreground">
            CloudWise
          </p>
          <p className="truncate text-[11px] font-medium text-muted">
            Infrastructure Intelligence
          </p>
        </div>
      </Link>

      {/* Grouped Navigation */}
      <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {group.heading}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                // Distinct active check: /how-we-decide appears under two friendly labels
                const isExactMatch =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      (item.href !== "/how-we-decide" &&
                        pathname.startsWith(`${item.href}/`));
                const isActive =
                  isExactMatch && item.label !== "Cloud Recommendations";

                return (
                  <li key={`${group.heading}-${item.label}`}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className="cw-nav-link flex items-center gap-2.5 rounded-lg border-s-[3px] border-transparent px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Subtle platform footer */}
      <div className="border-t border-border p-4">
        <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-foreground">
              Rate Card Engine
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
              <span
                className="h-1.5 w-1.5 rounded-full bg-success"
                aria-hidden="true"
              />
              Live
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-muted">
            Deterministic cloud cost & scaling advisor.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = pathname.startsWith("/scenario/")
    ? "Scenario Report"
    : PAGE_TITLES[pathname] ?? "CloudWise";

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-background">
      {/* Keyboard accessibility skip link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile drawer backdrop + sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute top-3.5 right-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-strong bg-surface text-foreground hover:bg-surface-subtle lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {pageTitle}
              </h1>
              <p className="hidden truncate text-[11px] text-muted sm:block">
                Make smarter infrastructure decisions. Optimize every cloud resource.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/estimator"
              className="hidden items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:inline-flex"
            >
              Analyze Workload
            </Link>
            <ThemeToggle />
          </div>
        </header>

        {/* Page body */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
