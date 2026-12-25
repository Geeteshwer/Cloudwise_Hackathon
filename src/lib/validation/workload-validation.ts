import type {
  ApplicationApproach,
  WorkloadFieldErrors,
  WorkloadFormState,
  WorkloadType,
  WorkloadValidationResult,
} from "@/types/workload";
import {
  APPLICATION_APPROACH_OPTIONS,
  computeTrafficStats,
  formatHourLabel,
  HOURS_IN_DAY,
  WORKLOAD_TYPE_OPTIONS,
} from "@/lib/templates/workload-templates";

const VALID_WORKLOAD_TYPES = new Set<WorkloadType>(
  WORKLOAD_TYPE_OPTIONS.map((option) => option.value)
);

const VALID_APPLICATION_APPROACHES = new Set<ApplicationApproach>(
  APPLICATION_APPROACH_OPTIONS.map((option) => option.value)
);

const MAX_PROJECT_NAME_LENGTH = 100;
const MAX_USERS = 10_000_000;
const MAX_RPS = 1_000_000;
const MAX_GB = 10_000_000;

/**
 * Safely parses a string into a finite number.
 * Rejects empty strings, whitespace, NaN, Infinity, -Infinity, and non-numeric text.
 */
function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

/**
 * Creates a clean empty errors object matching the 24-hour array length.
 */
export function createEmptyErrors(): WorkloadFieldErrors {
  return {
    hourlyTraffic: Array.from({ length: HOURS_IN_DAY }, () => null),
  };
}

/**
 * Validates one individual hourly traffic entry (used for inline blur feedback).
 */
export function validateSingleHour(raw: string, hour: number): {
  value: number | null;
  error: string | null;
} {
  const label = formatHourLabel(hour);
  if (raw.trim() === "") {
    return { value: null, error: `${label} traffic is required.` };
  }
  const parsed = parseFiniteNumber(raw);
  if (parsed === null) {
    return {
      value: null,
      error: `${label} must be a valid finite number (not NaN or Infinity).`,
    };
  }
  if (parsed < 0) {
    return { value: null, error: `${label} cannot be negative.` };
  }
  if (parsed > MAX_RPS) {
    return {
      value: null,
      error: `${label} must be ${MAX_RPS.toLocaleString("en-IN")} req/s or less.`,
    };
  }
  return { value: Math.round(parsed * 100) / 100, error: null };
}

/**
 * Validates the entire WorkloadFormState and returns either strongly-typed
 * WorkloadInput data or field-level error messages.
 *
 * This function is completely independent of React so it can be unit tested
 * and reused directly with backend APIs.
 */
export function validateWorkloadForm(
  form: WorkloadFormState
): WorkloadValidationResult {
  const errors = createEmptyErrors();

  // 1. Project name
  const projectName = form.projectName.trim();
  if (projectName.length === 0) {
    errors.projectName = "Please enter a project or startup name.";
  } else if (projectName.length > MAX_PROJECT_NAME_LENGTH) {
    errors.projectName = `Project name must be ${MAX_PROJECT_NAME_LENGTH} characters or fewer.`;
  }

  // 2. Number of users (positive integer)
  const users = parseFiniteNumber(form.users);
  if (form.users.trim() === "") {
    errors.users = "Please enter the expected number of users.";
  } else if (users === null) {
    errors.users = "Users must be a valid finite number.";
  } else if (users <= 0) {
    errors.users = "Number of users must be greater than zero.";
  } else if (!Number.isInteger(users)) {
    errors.users = "Number of users must be a whole number (no decimals).";
  } else if (users > MAX_USERS) {
    errors.users = `Users must be ${MAX_USERS.toLocaleString("en-IN")} or fewer.`;
  }

  // 3. Workload type & application approach
  if (!VALID_WORKLOAD_TYPES.has(form.workloadType)) {
    errors.workloadType = "Please select a valid workload type.";
  }

  if (!VALID_APPLICATION_APPROACHES.has(form.applicationApproach)) {
    errors.applicationApproach =
      "Please choose how your team plans to run or acquire the software.";
  }

  // 4. Storage requirement (GB, >= 0)
  const storageGb = parseFiniteNumber(form.storageGb);
  if (form.storageGb.trim() === "") {
    errors.storageGb = "Please enter monthly storage in GB (0 or higher).";
  } else if (storageGb === null) {
    errors.storageGb = "Storage must be a valid finite number.";
  } else if (storageGb < 0) {
    errors.storageGb = "Storage cannot be negative.";
  } else if (storageGb > MAX_GB) {
    errors.storageGb = `Storage must be ${MAX_GB.toLocaleString("en-IN")} GB or less.`;
  }

  // 5. Data transfer out (GB, >= 0)
  const dataTransferGb = parseFiniteNumber(form.dataTransferGb);
  if (form.dataTransferGb.trim() === "") {
    errors.dataTransferGb =
      "Please enter monthly data transfer out in GB (0 or higher).";
  } else if (dataTransferGb === null) {
    errors.dataTransferGb = "Data transfer out must be a valid finite number.";
  } else if (dataTransferGb < 0) {
    errors.dataTransferGb = "Data transfer out cannot be negative.";
  } else if (dataTransferGb > MAX_GB) {
    errors.dataTransferGb = `Data transfer out must be ${MAX_GB.toLocaleString("en-IN")} GB or less.`;
  }

  // 6. 24-hour traffic curve
  const parsedHourlyTraffic: number[] = [];
  let hourlyErrorCount = 0;

  if (!Array.isArray(form.hourlyTraffic) || form.hourlyTraffic.length !== HOURS_IN_DAY) {
    errors.hourlyTrafficSummary = `Traffic curve must contain exactly ${HOURS_IN_DAY} hourly values (00:00 to 23:00).`;
    hourlyErrorCount += 1;
  } else {
    for (let hour = 0; hour < HOURS_IN_DAY; hour += 1) {
      const result = validateSingleHour(form.hourlyTraffic[hour] ?? "", hour);
      if (result.error || result.value === null) {
        errors.hourlyTraffic[hour] = result.error ?? `Invalid value at ${formatHourLabel(hour)}.`;
        hourlyErrorCount += 1;
      } else {
        parsedHourlyTraffic.push(result.value);
      }
    }
    if (hourlyErrorCount > 0) {
      errors.hourlyTrafficSummary = `${hourlyErrorCount} hourly traffic ${hourlyErrorCount === 1 ? "entry needs" : "entries need"} attention.`;
    }
  }

  const curveStats =
    parsedHourlyTraffic.length === HOURS_IN_DAY
      ? computeTrafficStats(parsedHourlyTraffic)
      : null;

  // 7. Average requests per second
  const avgRps = parseFiniteNumber(form.avgRps);
  if (form.avgRps.trim() === "") {
    errors.avgRps = "Please enter the average requests per second.";
  } else if (avgRps === null) {
    errors.avgRps = "Average req/s must be a valid finite number.";
  } else if (avgRps < 0) {
    errors.avgRps = "Average req/s cannot be negative.";
  } else if (avgRps > MAX_RPS) {
    errors.avgRps = `Average req/s must be ${MAX_RPS.toLocaleString("en-IN")} or less.`;
  }

  // 8. Peak requests per second (checked against avgRps and the 24-hour curve peak)
  const peakRps = parseFiniteNumber(form.peakRps);
  if (form.peakRps.trim() === "") {
    errors.peakRps = "Please enter the peak requests per second.";
  } else if (peakRps === null) {
    errors.peakRps = "Peak req/s must be a valid finite number.";
  } else if (peakRps < 0) {
    errors.peakRps = "Peak req/s cannot be negative.";
  } else if (peakRps > MAX_RPS) {
    errors.peakRps = `Peak req/s must be ${MAX_RPS.toLocaleString("en-IN")} or less.`;
  } else if (avgRps !== null && peakRps < avgRps) {
    errors.peakRps =
      "Peak req/s must be greater than or equal to average req/s.";
  } else if (curveStats !== null && peakRps < curveStats.peakRps) {
    errors.peakRps = `Peak req/s cannot be below the 24-hour curve peak (${curveStats.peakRps} req/s). Click "Sync with Curve" to match.`;
  }

  // Count all errors
  const topLevelErrors = [
    errors.projectName,
    errors.users,
    errors.avgRps,
    errors.peakRps,
    errors.storageGb,
    errors.dataTransferGb,
    errors.applicationApproach,
    errors.workloadType,
    errors.hourlyTrafficSummary,
  ].filter(Boolean).length;

  const errorCount = topLevelErrors;

  if (
    errorCount > 0 ||
    users === null ||
    avgRps === null ||
    peakRps === null ||
    storageGb === null ||
    dataTransferGb === null ||
    parsedHourlyTraffic.length !== HOURS_IN_DAY
  ) {
    return { valid: false, data: null, errors, errorCount };
  }

  return {
    valid: true,
    errorCount: 0,
    errors,
    data: {
      projectName,
      users,
      avgRps: Math.round(avgRps * 100) / 100,
      peakRps: Math.round(peakRps * 100) / 100,
      storageGb: Math.round(storageGb * 100) / 100,
      dataTransferGb: Math.round(dataTransferGb * 100) / 100,
      requiresOsControl: Boolean(form.requiresOsControl),
      mustStayOnCampus: Boolean(form.mustStayOnCampus),
      applicationApproach: form.applicationApproach,
      usesPublicCloudResources: Boolean(form.usesPublicCloudResources),
      sharedByCommonOrgGroup: Boolean(form.sharedByCommonOrgGroup),
      workloadType: form.workloadType,
      templateId: form.templateId,
      hourlyTraffic: parsedHourlyTraffic,
    },
  };
}

/**
 * Helper to validate an untrusted JSON object (e.g. from a future POST /api/estimate call).
 */
export function validateWorkloadArrayLength(hourlyTraffic: unknown): string | null {
  if (!Array.isArray(hourlyTraffic)) {
    return "Hourly traffic must be an array of 24 numbers.";
  }
  if (hourlyTraffic.length !== HOURS_IN_DAY) {
    return `Hourly traffic must have exactly ${HOURS_IN_DAY} entries, received ${hourlyTraffic.length}.`;
  }
  for (let i = 0; i < hourlyTraffic.length; i += 1) {
    const val = hourlyTraffic[i];
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      return `Invalid traffic value at hour ${formatHourLabel(i)}.`;
    }
  }
  return null;
}
