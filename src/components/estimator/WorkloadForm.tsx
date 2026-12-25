"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import type {
  ApplicationApproach,
  WorkloadFieldErrors,
  WorkloadFormState,
  WorkloadInput,
  WorkloadTemplateId,
  WorkloadType,
} from "@/types/workload";
import type { EstimateApiError, EstimateApiSuccess } from "@/types/cost";
import type { RecommendationSuccess } from "@/types/recommendation";
import {
  APPLICATION_APPROACH_OPTIONS,
  computeTrafficStats,
  formatHourLabel,
  getTemplateById,
  HOURS_IN_DAY,
  WORKLOAD_TEMPLATES,
  WORKLOAD_TYPE_OPTIONS,
  workloadInputToFormState,
} from "@/lib/templates/workload-templates";
import {
  createEmptyErrors,
  validateWorkloadForm,
} from "@/lib/validation/workload-validation";
import { generateCloudRecommendation } from "@/lib/recommendation/recommendation-engine";
import {
  saveActiveEstimate,
  saveActiveWorkload,
} from "@/lib/storage/active-workload";
import { TemplateSelector } from "@/components/estimator/TemplateSelector";
import { TrafficCurveEditor } from "@/components/estimator/TrafficCurveEditor";
import { RecommendationPanel } from "@/components/estimator/RecommendationPanel";
import { CostComparisonView } from "@/components/costs/CostComparisonView";
import { SaveScenarioButton } from "@/components/scenarios/SaveScenarioButton";

type TopLevelField =
  | "projectName"
  | "users"
  | "avgRps"
  | "peakRps"
  | "storageGb"
  | "dataTransferGb"
  | "applicationApproach"
  | "workloadType";

const INITIAL_TEMPLATE = WORKLOAD_TEMPLATES[0];

/**
 * Main interactive Workload Estimator form (Phase 2).
 *
 * Manages:
 * - Template selection (5 presets)
 * - Workload specifications & residency/OS control flags
 * - Live 24-hour traffic curve synced with peak/average request rates
 * - Non-intrusive validation (on blur + on submit, clears on edit)
 * - Validated JSON payload preview ready for Phase 4's POST /api/estimate
 */
export function WorkloadForm() {
  const [form, setForm] = useState<WorkloadFormState>(() =>
    workloadInputToFormState(INITIAL_TEMPLATE.sample)
  );
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<TopLevelField, boolean>>
  >({});
  const [touchedHours, setTouchedHours] = useState<boolean[]>(() =>
    Array.from({ length: HOURS_IN_DAY }, () => false)
  );
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [validatedOutput, setValidatedOutput] = useState<WorkloadInput | null>(
    null
  );
  const [recommendation, setRecommendation] =
    useState<RecommendationSuccess | null>(null);
  const [estimateResult, setEstimateResult] =
    useState<EstimateApiSuccess | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const activeTemplate = useMemo(
    () => getTemplateById(form.templateId),
    [form.templateId]
  );

  // Run pure validator whenever form changes so feedback stays accurate
  const validation = useMemo(() => validateWorkloadForm(form), [form]);

  const curveStats = useMemo(() => {
    const nums = form.hourlyTraffic.map((raw) => {
      const n = Number(raw);
      return raw.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : 0;
    });
    return computeTrafficStats(nums);
  }, [form.hourlyTraffic]);

  const showFieldError = useCallback(
    (field: TopLevelField): string | undefined => {
      if (!hasSubmitted && !touchedFields[field]) return undefined;
      return validation.errors[field];
    },
    [hasSubmitted, touchedFields, validation.errors]
  );

  const handleTemplateSelect = (templateId: WorkloadTemplateId) => {
    const template = getTemplateById(templateId);
    setForm(workloadInputToFormState(template.sample));
    setTouchedFields({});
    setTouchedHours(Array.from({ length: HOURS_IN_DAY }, () => false));
    setHasSubmitted(false);
    setValidatedOutput(null);
    setRecommendation(null);
    setEstimateResult(null);
    setEstimateError(null);
    setCopied(false);
  };

  const handleFieldChange = (field: TopLevelField, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setValidatedOutput(null);
    setRecommendation(null);
    setEstimateResult(null);
    setEstimateError(null);
  };

  const handleFieldBlur = (field: TopLevelField) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
  };

  const handleHourChange = (hour: number, rawValue: string) => {
    setForm((prev) => {
      const nextHourly = [...prev.hourlyTraffic];
      nextHourly[hour] = rawValue;

      // Keep avgRps and peakRps consistent with the edited curve when all 24 entries are valid
      const allValid = nextHourly.every((entry) => {
        if (entry.trim() === "") return false;
        const parsed = Number(entry);
        return Number.isFinite(parsed) && parsed >= 0;
      });

      if (allValid) {
        const stats = computeTrafficStats(nextHourly.map(Number));
        return {
          ...prev,
          hourlyTraffic: nextHourly,
          avgRps: String(stats.averageRps),
          peakRps: String(stats.peakRps),
        };
      }

      return { ...prev, hourlyTraffic: nextHourly };
    });
    setValidatedOutput(null);
    setRecommendation(null);
    setEstimateResult(null);
    setEstimateError(null);
  };

  const handleHourBlur = (hour: number) => {
    setTouchedHours((prev) => {
      const next = [...prev];
      next[hour] = true;
      return next;
    });
  };

  const handleSyncWithCurve = () => {
    setForm((prev) => ({
      ...prev,
      avgRps: String(curveStats.averageRps),
      peakRps: String(curveStats.peakRps),
    }));
    setTouchedFields((prev) => ({ ...prev, avgRps: false, peakRps: false }));
    setValidatedOutput(null);
    setRecommendation(null);
    setEstimateResult(null);
    setEstimateError(null);
  };

  const handleResetCurve = () => {
    const template = getTemplateById(form.templateId);
    const stats = computeTrafficStats(template.sample.hourlyTraffic);
    setForm((prev) => ({
      ...prev,
      hourlyTraffic: template.sample.hourlyTraffic.map(String),
      avgRps: String(stats.averageRps),
      peakRps: String(stats.peakRps),
    }));
    setTouchedHours(Array.from({ length: HOURS_IN_DAY }, () => false));
    setValidatedOutput(null);
    setRecommendation(null);
    setEstimateResult(null);
    setEstimateError(null);
  };

  const handleResetEntireForm = () => {
    handleTemplateSelect(form.templateId);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasSubmitted(true);
    setTouchedHours(Array.from({ length: HOURS_IN_DAY }, () => true));

    const result = validateWorkloadForm(form);
    if (!result.valid || !result.data) {
      setValidatedOutput(null);
      setRecommendation(null);
      // Move focus to the error summary so keyboard and screen-reader users hear the issue
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
      return;
    }

    setValidatedOutput(result.data);
    saveActiveWorkload(result.data);
    const recResult = generateCloudRecommendation(result.data);
    setRecommendation(recResult.ok ? recResult : null);
  };

  const handleCalculateCost = async () => {
    setHasSubmitted(true);
    setTouchedHours(Array.from({ length: HOURS_IN_DAY }, () => true));
    setEstimateError(null);

    const result = validateWorkloadForm(form);
    if (!result.valid || !result.data) {
      setValidatedOutput(null);
      setRecommendation(null);
      setEstimateResult(null);
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
      return;
    }

    setValidatedOutput(result.data);
    saveActiveWorkload(result.data);
    setEstimateLoading(true);

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });

      const data = (await response.json()) as
        | EstimateApiSuccess
        | EstimateApiError;

      if (!response.ok || !data.ok) {
        const message = !data.ok
          ? data.details?.length
            ? `${data.error} (${data.details.join(" ")})`
            : data.error
          : `Request failed with HTTP ${response.status}`;
        setEstimateError(message);
        setEstimateResult(null);
        return;
      }

      setRecommendation(data.recommendation);
      setEstimateResult(data);
      saveActiveEstimate(data);
    } catch (err) {
      setEstimateError(
        err instanceof Error
          ? err.message
          : "Could not reach POST /api/estimate."
      );
      setEstimateResult(null);
    } finally {
      setEstimateLoading(false);
    }
  };

  const handleCopyJson = async () => {
    if (!validatedOutput) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(validatedOutput, null, 2)
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const visibleHourlyErrors: WorkloadFieldErrors["hourlyTraffic"] =
    hasSubmitted
      ? validation.errors.hourlyTraffic
      : createEmptyErrors().hourlyTraffic.map((_, idx) =>
          touchedHours[idx] ? validation.errors.hourlyTraffic[idx] : null
        );

  const visibleSummaryError =
    hasSubmitted && validation.errors.hourlyTrafficSummary
      ? validation.errors.hourlyTrafficSummary
      : undefined;

  const isPeakOutOfSync =
    form.peakRps.trim() !== "" &&
    Number.isFinite(Number(form.peakRps)) &&
    Number(form.peakRps) !== curveStats.peakRps;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Validation error summary shown only after failed submit */}
      {hasSubmitted && !validation.valid && (
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger-soft p-4 focus:outline-2 focus:outline-danger"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-danger"
              aria-hidden="true"
            />
            <div className="text-sm">
              <p className="font-semibold text-danger">
                Please fix {validation.errorCount}{" "}
                {validation.errorCount === 1 ? "issue" : "issues"} before
                continuing.
              </p>
              <p className="mt-0.5 text-xs text-danger/90">
                Highlighted fields below explain what needs to be updated.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 1. Template selector */}
      <TemplateSelector
        templates={WORKLOAD_TEMPLATES}
        selectedId={form.templateId}
        onSelect={handleTemplateSelect}
      />

      {/* 2. Core workload inputs */}
      <section
        aria-labelledby="workload-inputs-heading"
        className="rounded-xl border border-border bg-surface p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="workload-inputs-heading"
              className="text-sm font-semibold text-foreground"
            >
              2. Workload Specifications
            </h3>
            <p className="mt-1 text-xs text-muted">
              Enter your expected traffic, storage, outbound transfer, and
              architectural constraints.
            </p>
          </div>
          {isPeakOutOfSync && (
            <button
              type="button"
              onClick={handleSyncWithCurve}
              className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-text hover:opacity-90 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Sync with Curve ({curveStats.peakRps} req/s peak)
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Project name */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="projectName"
              className="text-sm font-medium text-foreground"
            >
              Project or startup name{" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <input
              id="projectName"
              name="projectName"
              type="text"
              required
              maxLength={100}
              value={form.projectName}
              onChange={(e) => handleFieldChange("projectName", e.target.value)}
              onBlur={() => handleFieldBlur("projectName")}
              aria-invalid={showFieldError("projectName") ? "true" : "false"}
              aria-describedby={
                showFieldError("projectName")
                  ? "projectName-hint projectName-error"
                  : "projectName-hint"
              }
              className={`w-full rounded-lg border bg-surface px-3 py-2.5 text-base text-foreground transition-colors sm:text-sm ${
                showFieldError("projectName")
                  ? "border-danger bg-danger-soft/40"
                  : "border-border-strong focus:border-accent"
              }`}
            />
            <span id="projectName-hint" className="text-xs text-muted">
              Used to label saved scenarios in Neon DB (Phase 6).
            </span>
            {showFieldError("projectName") && (
              <p
                id="projectName-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("projectName")}</span>
              </p>
            )}
          </div>

          {/* Workload type */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="workloadType"
              className="text-sm font-medium text-foreground"
            >
              Workload type{" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <select
              id="workloadType"
              name="workloadType"
              required
              value={form.workloadType}
              onChange={(e) =>
                handleFieldChange("workloadType", e.target.value as WorkloadType)
              }
              onBlur={() => handleFieldBlur("workloadType")}
              aria-invalid={showFieldError("workloadType") ? "true" : "false"}
              aria-describedby={
                showFieldError("workloadType")
                  ? "workloadType-hint workloadType-error"
                  : "workloadType-hint"
              }
              className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2.5 text-base text-foreground transition-colors focus:border-accent sm:text-sm"
            >
              {WORKLOAD_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span id="workloadType-hint" className="text-xs text-muted">
              Helps justify service and deployment model rules (Phase 3).
            </span>
            {showFieldError("workloadType") && (
              <p
                id="workloadType-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("workloadType")}</span>
              </p>
            )}
          </div>

          {/* Number of users */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="users"
              className="text-sm font-medium text-foreground"
            >
              Number of users{" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <input
              id="users"
              name="users"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              required
              value={form.users}
              onChange={(e) => handleFieldChange("users", e.target.value)}
              onBlur={() => handleFieldBlur("users")}
              aria-invalid={showFieldError("users") ? "true" : "false"}
              aria-describedby={
                showFieldError("users")
                  ? "users-hint users-error"
                  : "users-hint"
              }
              className={`w-full rounded-lg border bg-surface px-3 py-2.5 font-mono text-base tabular-nums text-foreground transition-colors sm:text-sm ${
                showFieldError("users")
                  ? "border-danger bg-danger-soft/40"
                  : "border-border-strong focus:border-accent"
              }`}
            />
            <span id="users-hint" className="text-xs text-muted">
              Whole number greater than 0. Used for SaaS pricing (₹150/user/mo).
            </span>
            {showFieldError("users") && (
              <p
                id="users-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("users")}</span>
              </p>
            )}
          </div>

          {/* Average requests per second */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="avgRps"
              className="text-sm font-medium text-foreground"
            >
              Average requests per second (req/s){" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <input
              id="avgRps"
              name="avgRps"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              value={form.avgRps}
              onChange={(e) => handleFieldChange("avgRps", e.target.value)}
              onBlur={() => handleFieldBlur("avgRps")}
              aria-invalid={showFieldError("avgRps") ? "true" : "false"}
              aria-describedby={
                showFieldError("avgRps")
                  ? "avgRps-hint avgRps-error"
                  : "avgRps-hint"
              }
              className={`w-full rounded-lg border bg-surface px-3 py-2.5 font-mono text-base tabular-nums text-foreground transition-colors sm:text-sm ${
                showFieldError("avgRps")
                  ? "border-danger bg-danger-soft/40"
                  : "border-border-strong focus:border-accent"
              }`}
            />
            <span id="avgRps-hint" className="text-xs text-muted">
              24-hour curve average is currently{" "}
              <strong className="font-mono text-foreground">
                {curveStats.averageRps} req/s
              </strong>
              .
            </span>
            {showFieldError("avgRps") && (
              <p
                id="avgRps-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("avgRps")}</span>
              </p>
            )}
          </div>

          {/* Peak requests per second */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="peakRps"
              className="text-sm font-medium text-foreground"
            >
              Peak requests per second (req/s){" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <input
              id="peakRps"
              name="peakRps"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              value={form.peakRps}
              onChange={(e) => handleFieldChange("peakRps", e.target.value)}
              onBlur={() => handleFieldBlur("peakRps")}
              aria-invalid={showFieldError("peakRps") ? "true" : "false"}
              aria-describedby={
                showFieldError("peakRps")
                  ? "peakRps-hint peakRps-error"
                  : "peakRps-hint"
              }
              className={`w-full rounded-lg border bg-surface px-3 py-2.5 font-mono text-base tabular-nums text-foreground transition-colors sm:text-sm ${
                showFieldError("peakRps")
                  ? "border-danger bg-danger-soft/40"
                  : "border-border-strong focus:border-accent"
              }`}
            />
            <span id="peakRps-hint" className="text-xs text-muted">
              Must be ≥ average req/s and ≥ curve peak (
              <strong className="font-mono text-foreground">
                {curveStats.peakRps} req/s
              </strong>{" "}
              at {formatHourLabel(curveStats.peakHour)}).
            </span>
            {showFieldError("peakRps") && (
              <p
                id="peakRps-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("peakRps")}</span>
              </p>
            )}
          </div>

          {/* Storage GB */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="storageGb"
              className="text-sm font-medium text-foreground"
            >
              Storage requirement (GB){" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <input
              id="storageGb"
              name="storageGb"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              value={form.storageGb}
              onChange={(e) => handleFieldChange("storageGb", e.target.value)}
              onBlur={() => handleFieldBlur("storageGb")}
              aria-invalid={showFieldError("storageGb") ? "true" : "false"}
              aria-describedby={
                showFieldError("storageGb")
                  ? "storageGb-hint storageGb-error"
                  : "storageGb-hint"
              }
              className={`w-full rounded-lg border bg-surface px-3 py-2.5 font-mono text-base tabular-nums text-foreground transition-colors sm:text-sm ${
                showFieldError("storageGb")
                  ? "border-danger bg-danger-soft/40"
                  : "border-border-strong focus:border-accent"
              }`}
            />
            <span id="storageGb-hint" className="text-xs text-muted">
              Persistent disk & media storage (₹2/GB/month on ABES rate card).
            </span>
            {showFieldError("storageGb") && (
              <p
                id="storageGb-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("storageGb")}</span>
              </p>
            )}
          </div>

          {/* Data transfer out GB */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="dataTransferGb"
              className="text-sm font-medium text-foreground"
            >
              Monthly data transfer out (GB){" "}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </label>
            <input
              id="dataTransferGb"
              name="dataTransferGb"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              value={form.dataTransferGb}
              onChange={(e) =>
                handleFieldChange("dataTransferGb", e.target.value)
              }
              onBlur={() => handleFieldBlur("dataTransferGb")}
              aria-invalid={showFieldError("dataTransferGb") ? "true" : "false"}
              aria-describedby={
                showFieldError("dataTransferGb")
                  ? "dataTransferGb-hint dataTransferGb-error"
                  : "dataTransferGb-hint"
              }
              className={`w-full rounded-lg border bg-surface px-3 py-2.5 font-mono text-base tabular-nums text-foreground transition-colors sm:text-sm ${
                showFieldError("dataTransferGb")
                  ? "border-danger bg-danger-soft/40"
                  : "border-border-strong focus:border-accent"
              }`}
            />
            <span id="dataTransferGb-hint" className="text-xs text-muted">
              Outbound internet egress traffic (₹5/GB on ABES rate card).
            </span>
            {showFieldError("dataTransferGb") && (
              <p
                id="dataTransferGb-error"
                className="flex items-center gap-1.5 text-xs text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showFieldError("dataTransferGb")}</span>
              </p>
            )}
          </div>
        </div>

        {/* Application approach (Service Model selector input) */}
        <fieldset className="mt-6 rounded-lg border border-border bg-surface-subtle/60 p-4">
          <legend className="text-sm font-medium text-foreground">
            How will you run or acquire the software?{" "}
            <span aria-hidden="true" className="text-danger">
              *
            </span>
          </legend>
          <p className="mt-1 text-xs text-muted">
            Used by the rule-based engine to distinguish SaaS, PaaS, and IaaS.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {APPLICATION_APPROACH_OPTIONS.map((option) => {
              const checked = form.applicationApproach === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    checked
                      ? "border-accent bg-accent-soft/70"
                      : "border-border bg-surface hover:border-border-strong"
                  }`}
                >
                  <input
                    type="radio"
                    name="applicationApproach"
                    value={option.value}
                    checked={checked}
                    onChange={() => {
                      setForm((prev) => ({
                        ...prev,
                        applicationApproach: option.value as ApplicationApproach,
                      }));
                      setValidatedOutput(null);
                      setRecommendation(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                  />
                  <span className="space-y-0.5">
                    <span className="block text-xs font-semibold text-foreground">
                      {option.label}
                    </span>
                    <span className="block text-[11px] leading-snug text-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {showFieldError("applicationApproach") && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{showFieldError("applicationApproach")}</span>
            </p>
          )}
        </fieldset>

        {/* Yes/No radio fieldsets for OS control & Deployment Model */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <fieldset className="rounded-lg border border-border bg-surface-subtle/60 p-4">
            <legend className="text-sm font-medium text-foreground">
              OS-level control required?
            </legend>
            <p className="mt-1 text-xs text-muted">
              Choose Yes if you need root SSH access, custom kernel modules, or
              manual VM patching. Takes precedence and recommends IaaS.
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="requiresOsControl"
                  value="yes"
                  checked={form.requiresOsControl === true}
                  onChange={() => {
                    setForm((prev) => ({ ...prev, requiresOsControl: true }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>Yes</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="requiresOsControl"
                  value="no"
                  checked={form.requiresOsControl === false}
                  onChange={() => {
                    setForm((prev) => ({ ...prev, requiresOsControl: false }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>No</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-border bg-surface-subtle/60 p-4">
            <legend className="text-sm font-medium text-foreground">
              Must data remain on campus?
            </legend>
            <p className="mt-1 text-xs text-muted">
              Choose Yes if institutional policy requires local hosting or
              restricted campus data residency.
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="mustStayOnCampus"
                  value="yes"
                  checked={form.mustStayOnCampus === true}
                  onChange={() => {
                    setForm((prev) => ({ ...prev, mustStayOnCampus: true }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>Yes</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="mustStayOnCampus"
                  value="no"
                  checked={form.mustStayOnCampus === false}
                  onChange={() => {
                    setForm((prev) => ({ ...prev, mustStayOnCampus: false }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>No</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-border bg-surface-subtle/60 p-4">
            <legend className="text-sm font-medium text-foreground">
              Will this workload also use public cloud resources?
            </legend>
            <p className="mt-1 text-xs text-muted">
              Choose Yes if you need public cloud bursting, CDN, or external
              cloud APIs alongside your core system (enables Hybrid when data
              stays on campus).
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="usesPublicCloudResources"
                  value="yes"
                  checked={form.usesPublicCloudResources === true}
                  onChange={() => {
                    setForm((prev) => ({
                      ...prev,
                      usesPublicCloudResources: true,
                    }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>Yes</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="usesPublicCloudResources"
                  value="no"
                  checked={form.usesPublicCloudResources === false}
                  onChange={() => {
                    setForm((prev) => ({
                      ...prev,
                      usesPublicCloudResources: false,
                    }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>No</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-border bg-surface-subtle/60 p-4">
            <legend className="text-sm font-medium text-foreground">
              Shared by organisations with common security / compliance needs?
            </legend>
            <p className="mt-1 text-xs text-muted">
              Choose Yes for consortia such as affiliated colleges, partner
              banks, or healthcare networks (used to evaluate Community Cloud).
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="sharedByCommonOrgGroup"
                  value="yes"
                  checked={form.sharedByCommonOrgGroup === true}
                  onChange={() => {
                    setForm((prev) => ({
                      ...prev,
                      sharedByCommonOrgGroup: true,
                    }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>Yes</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                <input
                  type="radio"
                  name="sharedByCommonOrgGroup"
                  value="no"
                  checked={form.sharedByCommonOrgGroup === false}
                  onChange={() => {
                    setForm((prev) => ({
                      ...prev,
                      sharedByCommonOrgGroup: false,
                    }));
                    setValidatedOutput(null);
                    setRecommendation(null);
                  }}
                  className="h-4 w-4 accent-accent"
                />
                <span>No</span>
              </label>
            </div>
          </fieldset>
        </div>
      </section>

      {/* 3. Traffic curve editor */}
      <TrafficCurveEditor
        values={form.hourlyTraffic}
        errors={visibleHourlyErrors}
        touchedHours={touchedHours}
        summaryError={visibleSummaryError}
        templateName={activeTemplate.name}
        onHourChange={handleHourChange}
        onHourBlur={handleHourBlur}
        onResetCurve={handleResetCurve}
      />

      {/* Form actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
        <button
          type="button"
          onClick={handleResetEntireForm}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset Form to {activeTemplate.name}
        </button>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="submit"
            disabled={estimateLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Validate & Recommend
          </button>

          <button
            type="button"
            onClick={() => void handleCalculateCost()}
            disabled={estimateLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {estimateLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Calculator className="h-4 w-4" aria-hidden="true" />
            )}
            {estimateLoading ? "Calculating…" : "Calculate Cost"}
          </button>
        </div>
      </div>

      {/* API Error state */}
      {estimateError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Cost estimate request failed</p>
            <p className="mt-0.5 text-xs">{estimateError}</p>
          </div>
        </div>
      )}

      {/* Phase 3 Recommendation results */}
      {recommendation && (
        <RecommendationPanel recommendation={recommendation} />
      )}

      {/* Phase 4 Monthly Cost Comparison results from POST /api/estimate */}
      {estimateResult && (
        <section
          aria-labelledby="estimator-costs-heading"
          className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent-text">
                Phase 4 · Returned by POST /api/estimate
              </span>
              <h3
                id="estimator-costs-heading"
                className="mt-2 text-lg font-semibold text-foreground"
              >
                Monthly Cost Comparison
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/costs"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface"
              >
                Open Full Cost View
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <SaveScenarioButton workload={estimateResult.workload} variant="primary" />
            </div>
          </div>

          <CostComparisonView
            costComparison={estimateResult.costComparison}
            workload={estimateResult.workload}
          />
        </section>
      )}

      {/* Validated payload preview (ready for Phase 4 APIs) */}
      {validatedOutput && (
        <section
          aria-live="polite"
          className="rounded-xl border border-success/40 bg-success-soft/50 p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Workload validated and ready
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  This clean JSON payload matches the{" "}
                  <code className="font-mono text-foreground">WorkloadInput</code>{" "}
                  interface and will be sent directly to{" "}
                  <code className="font-mono text-foreground">
                    POST /api/estimate
                  </code>{" "}
                  once Phases 3–4 are built.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  Copied JSON
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </button>
          </div>

          <pre className="mt-4 max-h-64 overflow-auto rounded-lg border border-border bg-surface p-4 font-mono text-xs leading-relaxed text-foreground">
            {JSON.stringify(validatedOutput, null, 2)}
          </pre>
        </section>
      )}
    </form>
  );
}
