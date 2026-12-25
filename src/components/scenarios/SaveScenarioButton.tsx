"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  X,
} from "lucide-react";
import type { ScalingComputeProfileId } from "@/types/scaling";
import type {
  SaveScenarioResponse,
  ScenarioApiError,
} from "@/types/scenario";
import type { WorkloadInput } from "@/types/workload";

interface SaveScenarioButtonProps {
  workload: WorkloadInput;
  computeProfileId?: ScalingComputeProfileId;
  variant?: "primary" | "secondary";
}

/**
 * Reusable Save Scenario button + inline form dialog.
 * Posts the workload (and optional selected compute profile) to POST /api/scenarios,
 * prevents duplicate submissions, and displays the shareable scenario URL on success.
 */
export function SaveScenarioButton({
  workload,
  computeProfileId,
  variant = "secondary",
}: SaveScenarioButtonProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(workload.projectName);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SaveScenarioResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleOpen = () => {
    setTitle(workload.projectName);
    setDescription("");
    setError(null);
    setSaved(null);
    setCopied(false);
    setOpen(true);
  };

  const handleClose = () => {
    if (saving) return;
    setOpen(false);
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a title for this scenario.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim() || undefined,
          workload,
          computeProfileId,
        }),
      });

      const data = (await response.json()) as
        | SaveScenarioResponse
        | ScenarioApiError;

      if (!response.ok || !data.success) {
        const message = !data.success
          ? data.details?.length
            ? `${data.error} (${data.details.join(" ")})`
            : data.error
          : `Failed to save scenario (HTTP ${response.status}).`;
        setError(message);
        return;
      }

      setSaved(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach POST /api/scenarios."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    if (!saved) return;
    const shareUrl = `${window.location.origin}${saved.scenarioUrl}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={
          variant === "primary"
            ? "inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
            : "inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle cursor-pointer"
        }
      >
        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
        Save Scenario
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-scenario-dialog-title"
        >
          <button
            type="button"
            className="fixed inset-0 bg-black/50"
            aria-label="Close save dialog"
            onClick={handleClose}
          />

          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="save-scenario-dialog-title"
                  className="text-base font-semibold text-foreground"
                >
                  {saved ? "Scenario Saved" : "Save Scenario to Cloud DB"}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  {saved
                    ? "Your snapshot is stored in Neon PostgreSQL and ready to share."
                    : "Stores inputs plus Phase 3–5 results recalculated server-side."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={saving}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {saved ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-2.5 rounded-lg border border-success/40 bg-success-soft/60 p-3.5 text-xs text-foreground">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">Shareable URL created</p>
                    <p className="break-all font-mono text-[11px] text-muted">
                      {saved.scenarioUrl}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-muted">
                  Note: Because this academic prototype has no authentication,
                  anyone with this link can view the saved scenario.
                </p>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                        Copied Link
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Link
                      </>
                    )}
                  </button>
                  <Link
                    href={saved.scenarioUrl}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                  >
                    Open Scenario
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="save-scenario-title"
                    className="text-xs font-medium text-foreground"
                  >
                    Scenario title <span className="text-danger">*</span>
                  </label>
                  <input
                    id="save-scenario-title"
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-foreground focus:border-accent"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="save-scenario-desc"
                    className="text-xs font-medium text-foreground"
                  >
                    Description <span className="text-muted">(optional)</span>
                  </label>
                  <textarea
                    id="save-scenario-desc"
                    rows={3}
                    maxLength={500}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., Peak exam-week load test comparing IaaS Small vs PaaS."
                    className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-foreground focus:border-accent"
                  />
                </div>

                <p className="rounded-lg border border-border bg-surface-subtle p-2.5 text-[11px] leading-snug text-muted">
                  Saved scenarios are publicly viewable via their shareable UUID
                  link (no login required in this hackathon project).
                </p>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft p-3 text-xs text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={saving}
                    className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {saving ? "Saving…" : "Save Scenario"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
