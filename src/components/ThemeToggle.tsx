"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Scheme = "light" | "dark";

const STORAGE_KEY = "color-scheme";

function getSystemScheme(): Scheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredOverride(): Scheme | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === "light" || raw === "dark" ? raw : null;
  } catch {
    return null;
  }
}

function applyMetaContent(override: Scheme | null) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", override ?? "light dark");
  }
}

/**
 * Two-state header theme toggle synced to <meta name="color-scheme">.
 * - Defaults to the OS preference (no localStorage entry).
 * - Stores an explicit override ONLY when it differs from the current OS preference.
 * - Removes the stored override when toggling back to match the OS preference.
 */
export function ThemeToggle() {
  const [renderedScheme, setRenderedScheme] = useState<Scheme>("light");
  const [hasOverride, setHasOverride] = useState(false);

  useEffect(() => {
    const syncState = () => {
      const override = getStoredOverride();
      setHasOverride(override !== null);
      setRenderedScheme(override ?? getSystemScheme());
      applyMetaContent(override);
    };

    syncState();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      // Keep any explicit override; only update rendered state when following system
      const override = getStoredOverride();
      if (override === null) {
        setRenderedScheme(media.matches ? "dark" : "light");
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        syncState();
      }
    };

    media.addEventListener("change", handleMediaChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      media.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const handleToggle = () => {
    const systemScheme = getSystemScheme();
    const target: Scheme = renderedScheme === "dark" ? "light" : "dark";

    let nextOverride: Scheme | null;
    if (target === systemScheme) {
      nextOverride = null;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors (e.g. private browsing restrictions)
      }
    } else {
      nextOverride = target;
      try {
        window.localStorage.setItem(STORAGE_KEY, target);
      } catch {
        // Ignore storage errors
      }
    }

    applyMetaContent(nextOverride);
    setHasOverride(nextOverride !== null);
    setRenderedScheme(target);
  };

  const nextLabel =
    renderedScheme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={nextLabel}
      title={
        hasOverride
          ? `${nextLabel} (currently pinned ${renderedScheme})`
          : `${nextLabel} (following system: ${renderedScheme})`
      }
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:bg-surface-subtle cursor-pointer"
    >
      {renderedScheme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
