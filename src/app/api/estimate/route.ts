import { NextResponse } from "next/server";
import type { EstimateApiError, EstimateApiSuccess } from "@/types/cost";
import type {
  ApplicationApproach,
  WorkloadFormState,
  WorkloadInput,
  WorkloadTemplateId,
  WorkloadType,
} from "@/types/workload";
import { validateWorkloadForm } from "@/lib/validation/workload-validation";
import { generateCloudRecommendation } from "@/lib/recommendation/recommendation-engine";
import { calculateMonthlyCosts } from "@/lib/cost/cost-engine";

/**
 * Safely validates untrusted JSON against the WorkloadInput shape by running
 * strict runtime type checks AND reusing the shared Phase 2 validator.
 */
function parseUntrustedWorkload(body: unknown): {
  data: WorkloadInput | null;
  errors: string[];
} {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      data: null,
      errors: ["Request body must be a valid JSON object."],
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

  const hourlyTrafficRaw = raw.hourlyTraffic;
  let hourlyTrafficStrings: string[] = [];
  if (!Array.isArray(hourlyTrafficRaw)) {
    typeErrors.push("hourlyTraffic must be an array of 24 finite numbers.");
  } else {
    hourlyTrafficStrings = hourlyTrafficRaw.map((entry, idx) => {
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
    hourlyTraffic: hourlyTrafficStrings,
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
 * POST /api/estimate
 *
 * Accepts a WorkloadInput JSON payload, validates it server-side, runs the
 * deterministic Phase 3 recommendation engine and Phase 4 monthly cost engine,
 * and returns the combined structured JSON response.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const payload: EstimateApiError = {
      ok: false,
      error: "Invalid JSON body. Please send a properly formatted JSON payload.",
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const parsed = parseUntrustedWorkload(body);
  if (!parsed.data || parsed.errors.length > 0) {
    const payload: EstimateApiError = {
      ok: false,
      error: "Workload input validation failed.",
      details: parsed.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const recommendation = generateCloudRecommendation(parsed.data);
  if (!recommendation.ok) {
    const payload: EstimateApiError = {
      ok: false,
      error: "Recommendation engine rejected the workload input.",
      details: recommendation.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const costComparison = calculateMonthlyCosts(parsed.data);
  if (!costComparison.ok) {
    const payload: EstimateApiError = {
      ok: false,
      error: "Cost calculator rejected the workload input.",
      details: costComparison.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const payload: EstimateApiSuccess = {
    ok: true,
    workload: parsed.data,
    recommendation,
    costComparison,
    generatedAt: new Date().toISOString(),
  };

  return NextResponse.json(payload, { status: 200 });
}
