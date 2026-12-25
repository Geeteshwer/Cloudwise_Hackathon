import type {
  ApplicationApproach,
  WorkloadFormState,
  WorkloadInput,
  WorkloadTemplateId,
  WorkloadType,
} from "@/types/workload";
import type { ScalingComputeProfileId } from "@/types/scaling";
import { validateWorkloadForm } from "@/lib/validation/workload-validation";
import { getComputeProfileById } from "@/lib/scaling/scaling-engine";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_TITLE_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 500;

/**
 * Validates that a route param or foreign key is a well-formed RFC UUID string.
 */
export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

/**
 * Validates an untrusted workload JSON object using strict runtime type checks
 * plus the shared Phase 2 validator.
 */
export function parseUntrustedWorkloadPayload(body: unknown): {
  data: WorkloadInput | null;
  errors: string[];
} {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      data: null,
      errors: ["workload must be a valid JSON object."],
    };
  }

  const raw = body as Record<string, unknown>;
  const typeErrors: string[] = [];

  const checkString = (field: string): string => {
    if (typeof raw[field] !== "string") {
      typeErrors.push(`${field} must be a string.`);
      return "";
    }
    return raw[field];
  };

  const checkNumberAsString = (field: string): string => {
    if (typeof raw[field] !== "number" || !Number.isFinite(raw[field])) {
      typeErrors.push(`${field} must be a finite number.`);
      return "";
    }
    return String(raw[field]);
  };

  const checkBoolean = (field: string): boolean => {
    if (typeof raw[field] !== "boolean") {
      typeErrors.push(`${field} must be a boolean (true or false).`);
      return false;
    }
    return raw[field];
  };

  const hourlyRaw = raw.hourlyTraffic;
  let hourlyStrings: string[] = [];
  if (!Array.isArray(hourlyRaw)) {
    typeErrors.push("hourlyTraffic must be an array of 24 finite numbers.");
  } else {
    hourlyStrings = hourlyRaw.map((entry, idx) => {
      if (typeof entry !== "number" || !Number.isFinite(entry)) {
        typeErrors.push(`hourlyTraffic[${idx}] must be a finite number.`);
        return "invalid";
      }
      return String(entry);
    });
  }

  const formShape: WorkloadFormState = {
    projectName: checkString("projectName"),
    users: checkNumberAsString("users"),
    avgRps: checkNumberAsString("avgRps"),
    peakRps: checkNumberAsString("peakRps"),
    storageGb: checkNumberAsString("storageGb"),
    dataTransferGb: checkNumberAsString("dataTransferGb"),
    requiresOsControl: checkBoolean("requiresOsControl"),
    mustStayOnCampus: checkBoolean("mustStayOnCampus"),
    applicationApproach: (typeof raw.applicationApproach === "string"
      ? raw.applicationApproach
      : "") as ApplicationApproach,
    usesPublicCloudResources: checkBoolean("usesPublicCloudResources"),
    sharedByCommonOrgGroup: checkBoolean("sharedByCommonOrgGroup"),
    workloadType: (typeof raw.workloadType === "string"
      ? raw.workloadType
      : "") as WorkloadType,
    templateId: (typeof raw.templateId === "string"
      ? raw.templateId
      : "custom") as WorkloadTemplateId,
    hourlyTraffic: hourlyStrings,
  };

  if (typeErrors.length > 0) {
    return { data: null, errors: typeErrors };
  }

  const validation = validateWorkloadForm(formShape);
  if (!validation.valid || !validation.data) {
    const messages: string[] = [];
    const e = validation.errors;
    if (e.projectName) messages.push(e.projectName);
    if (e.users) messages.push(e.users);
    if (e.avgRps) messages.push(e.avgRps);
    if (e.peakRps) messages.push(e.peakRps);
    if (e.storageGb) messages.push(e.storageGb);
    if (e.dataTransferGb) messages.push(e.dataTransferGb);
    if (e.applicationApproach) messages.push(e.applicationApproach);
    if (e.workloadType) messages.push(e.workloadType);
    if (e.hourlyTrafficSummary) messages.push(e.hourlyTrafficSummary);
    return { data: null, errors: messages };
  }

  return { data: validation.data, errors: [] };
}

/**
 * Validates the POST /api/scenarios request body.
 */
export function parseSaveScenarioBody(body: unknown): {
  data: {
    title: string;
    description: string | null;
    workload: WorkloadInput;
    computeProfileId?: ScalingComputeProfileId;
  } | null;
  errors: string[];
} {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      data: null,
      errors: ["Request body must be a valid JSON object."],
    };
  }

  const raw = body as Record<string, unknown>;
  const errors: string[] = [];

  const workloadParsed = parseUntrustedWorkloadPayload(raw.workload);
  if (!workloadParsed.data || workloadParsed.errors.length > 0) {
    errors.push(...workloadParsed.errors);
  }

  let title = workloadParsed.data?.projectName ?? "";
  if (raw.title !== undefined) {
    if (typeof raw.title !== "string") {
      errors.push("title must be a string.");
    } else {
      const trimmed = raw.title.trim();
      if (trimmed.length === 0) {
        errors.push("title cannot be empty.");
      } else if (trimmed.length > MAX_TITLE_LENGTH) {
        errors.push(`title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      } else {
        title = trimmed;
      }
    }
  }

  let description: string | null = null;
  if (raw.description !== undefined && raw.description !== null) {
    if (typeof raw.description !== "string") {
      errors.push("description must be a string.");
    } else {
      const trimmed = raw.description.trim();
      if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
        errors.push(
          `description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
        );
      } else {
        description = trimmed.length > 0 ? trimmed : null;
      }
    }
  }

  let computeProfileId: ScalingComputeProfileId | undefined;
  if (raw.computeProfileId !== undefined) {
    if (typeof raw.computeProfileId !== "string") {
      errors.push("computeProfileId must be a string.");
    } else if (
      !getComputeProfileById(raw.computeProfileId as ScalingComputeProfileId)
    ) {
      errors.push(
        `Invalid computeProfileId "${raw.computeProfileId}". Allowed: iaas-small, iaas-medium, iaas-large, paas.`
      );
    } else {
      computeProfileId = raw.computeProfileId as ScalingComputeProfileId;
    }
  }

  if (errors.length > 0 || !workloadParsed.data) {
    return { data: null, errors };
  }

  return {
    data: {
      title,
      description,
      workload: workloadParsed.data,
      computeProfileId,
    },
    errors: [],
  };
}
