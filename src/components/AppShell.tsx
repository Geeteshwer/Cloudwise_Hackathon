"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bookmark,
  BookOpen,
  Cloud,
  GitCompare,
  IndianRupee,
  Info,
  LayoutDashboard,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { APP_INFO, NAV_ITEMS, type NavItem } from "@/config/app";
import { ThemeToggle } from "@/components/ThemeToggle";

const ICONS: Record<NavItem["icon"], React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "sliders-horizontal": SlidersHorizontal,
  "indian-rupee": IndianRupee,
  activity: Activity,
  bookmark: Bookmark,
  "git-compare": GitCompare,
  "book-open": BookOpen,
  info: Info,
};

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
          <Cloud className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">
            {APP_INFO.name}
          </p>
          <p className="truncate text-xs text-muted">
            PS-{APP_INFO.problemNumber} · Roll {APP_INFO.rollNumberSuffix}
          </p>
        </div>
      </div>

      {/* Navigation list */}
      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted">
          Workspace
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.icon];
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className="cw-nav-link flex items-center justify-between gap-2 rounded-lg border-s-[3px] border-transparent px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.status === "upcoming" && (
                    <span className="shrink-0 rounded-md border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted">
                      P{item.phase}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer status note */}
      <div className="border-t border-border p-4">
        <div className="rounded-lg border border-border bg-surface-subtle p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-foreground">
              ABES Rate Card
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-medium text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
              Zero-cost
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Deadline: {APP_INFO.submissionDeadline}
          </p>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem =
    NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? null;

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-background">
      {/* Keyboard accessibility skip link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:sticky lg:top-0 lg:block lg:h-screen">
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
            className="fixed inset-0 bg-black/40"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-xl">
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-subtle lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {activeItem ? activeItem.label : APP_INFO.name}
              </h1>
              <p className="hidden truncate text-xs text-muted sm:block">
                {APP_INFO.institution} · {APP_INFO.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted sm:inline-flex">
              ABES · PS-{APP_INFO.problemNumber}
            </span>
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
