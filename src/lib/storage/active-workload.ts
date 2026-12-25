import type { EstimateApiSuccess } from "@/types/cost";
import type { WorkloadInput } from "@/types/workload";

const WORKLOAD_STORAGE_KEY = "cloudwise:last-workload";
const ESTIMATE_STORAGE_KEY = "cloudwise:last-estimate";

/**
 * Persists the user's latest validated workload & API response inside the
 * current browser tab (sessionStorage) so navigating between /estimator and
 * /costs feels seamless.
 *
 * NOTE: This is NOT permanent database storage — Neon PostgreSQL arrives in Phase 6.
 */
export function saveActiveEstimate(estimate: EstimateApiSuccess): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      WORKLOAD_STORAGE_KEY,
      JSON.stringify(estimate.workload)
    );
    window.sessionStorage.setItem(
      ESTIMATE_STORAGE_KEY,
      JSON.stringify(estimate)
    );
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function saveActiveWorkload(workload: WorkloadInput): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      WORKLOAD_STORAGE_KEY,
      JSON.stringify(workload)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveEstimate(): EstimateApiSuccess | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ESTIMATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EstimateApiSuccess;
    return parsed?.ok === true && parsed.costComparison?.ok === true
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function loadActiveWorkload(): WorkloadInput | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WorkloadInput;
  } catch {
    return null;
  }
}
