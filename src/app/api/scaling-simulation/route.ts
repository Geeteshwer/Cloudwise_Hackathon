import { NextResponse } from "next/server";
import type {
  ScalingApiError,
  ScalingApiSuccess,
  ScalingComputeProfileId,
} from "@/types/scaling";
import type {
  ApplicationApproach,
  WorkloadFormState,
  WorkloadInput,
  WorkloadTemplateId,
  WorkloadType,
} from "@/types/workload";
import { validateWorkloadForm } from "@/lib/validation/workload-validation";
import {
  getComputeProfileById,
  runScalingSimulation,
} from "@/lib/scaling/scaling-engine";

/**
 * Validates untrusted JSON body containing a WorkloadInput (or { workload, profileId }).
 */
function parseScalingRequest(body: unknown): {
  workload: WorkloadInput | null;
  profileId: ScalingComputeProfileId | undefined;
  errors: string[];
} {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      workload: null,
      profileId: undefined,
      errors: ["Request body must be a valid JSON object."],
    };
  }

  const envelope = body as Record<string, unknown>;
  const rawProfileId = envelope.profileId;
  const rawWorkload =
    envelope.workload && typeof envelope.workload === "object"
      ? (envelope.workload as Record<string, unknown>)
      : envelope;

  let profileId: ScalingComputeProfileId | undefined;
  const typeErrors: string[] = [];

  if (rawProfileId !== undefined) {
    if (typeof rawProfileId !== "string") {
      typeErrors.push("profileId must be a string.");
    } else if (!getComputeProfileById(rawProfileId as ScalingComputeProfileId)) {
      typeErrors.push(
        `Invalid profileId "${rawProfileId}". Allowed: iaas-small, iaas-medium, iaas-large, paas.`
      );
    } else {
      profileId = rawProfileId as ScalingComputeProfileId;
    }
  }

  const checkString = (field: string): string => {
    if (typeof rawWorkload[field] !== "string") {
      typeErrors.push(`${field} must be a string.`);
      return "";
    }
    return rawWorkload[field];
  };

  const checkNumberAsString = (field: string): string => {
    if (
      typeof rawWorkload[field] !== "number" ||
      !Number.isFinite(rawWorkload[field])
    ) {
      typeErrors.push(`${field} must be a finite number.`);
      return "";
    }
    return String(rawWorkload[field]);
  };

  const checkBoolean = (field: string): boolean => {
    if (typeof rawWorkload[field] !== "boolean") {
      typeErrors.push(`${field} must be a boolean (true or false).`);
      return false;
    }
    return rawWorkload[field];
  };

  const hourlyRaw = rawWorkload.hourlyTraffic;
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
    applicationApproach: (typeof rawWorkload.applicationApproach === "string"
      ? rawWorkload.applicationApproach
      : "") as ApplicationApproach,
    usesPublicCloudResources: checkBoolean("usesPublicCloudResources"),
    sharedByCommonOrgGroup: checkBoolean("sharedByCommonOrgGroup"),
    workloadType: (typeof rawWorkload.workloadType === "string"
      ? rawWorkload.workloadType
      : "") as WorkloadType,
    templateId: (typeof rawWorkload.templateId === "string"
      ? rawWorkload.templateId
      : "custom") as WorkloadTemplateId,
    hourlyTraffic: hourlyStrings,
  };

  if (typeErrors.length > 0) {
    return { workload: null, profileId, errors: typeErrors };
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
    return { workload: null, profileId, errors: messages };
  }

  return { workload: validation.data, profileId, errors: [] };
}

/**
 * POST /api/scaling-simulation
 *
 * Runs the causal 24-hour Elastic Scaling Simulator server-side and compares
 * Fixed Peak Provisioning vs Elastic Provisioning over a 30-day (720-hour) month.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const payload: ScalingApiError = {
      ok: false,
      error: "Invalid JSON body. Please send a properly formatted JSON payload.",
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const parsed = parseScalingRequest(body);
  if (!parsed.workload || parsed.errors.length > 0) {
    const payload: ScalingApiError = {
      ok: false,
      error: "Scaling simulation input validation failed.",
      details: parsed.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const simulation = runScalingSimulation({
    projectName: parsed.workload.projectName,
    hourlyTraffic: parsed.workload.hourlyTraffic,
    storageGb: parsed.workload.storageGb,
    dataTransferGb: parsed.workload.dataTransferGb,
    profileId: parsed.profileId,
  });

  if (!simulation.ok) {
    const payload: ScalingApiError = {
      ok: false,
      error: "Simulation engine rejected the workload input.",
      details: simulation.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const payload: ScalingApiSuccess = {
    ok: true,
    workload: parsed.workload,
    simulation,
    generatedAt: new Date().toISOString(),
  };

  return NextResponse.json(payload, { status: 200 });
}
