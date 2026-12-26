import { NextResponse } from "next/server";
import type {
  ScalingApiError,
  ScalingApiSuccess,
  ScalingComputeProfileId,
} from "@/types/scaling";
import { parseUntrustedWorkloadPayload } from "@/lib/scenarios/validation";
import {
  getComputeProfileById,
  runScalingSimulation,
} from "@/lib/scaling/scaling-engine";
import { logSafeServerError, readBoundedJson } from "@/lib/security/http";

/**
 * POST /api/scaling-simulation
 *
 * Accepts a bounded WorkloadInput (or { workload, profileId }) JSON body,
 * validates it server-side with the shared validator, and runs the causal
 * 24-hour Elastic Scaling Simulator.
 */
export async function POST(request: Request) {
  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) {
    const payload: ScalingApiError = {
      ok: false,
      error: bodyResult.error,
    };
    return NextResponse.json(payload, { status: bodyResult.status });
  }

  const body = bodyResult.data;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const payload: ScalingApiError = {
      ok: false,
      error: "Request body must be a valid JSON object.",
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const envelope = body as Record<string, unknown>;
  const rawProfileId = envelope.profileId;
  const rawWorkload =
    envelope.workload && typeof envelope.workload === "object"
      ? envelope.workload
      : envelope;

  let profileId: ScalingComputeProfileId | undefined;
  const errors: string[] = [];

  if (rawProfileId !== undefined) {
    if (typeof rawProfileId !== "string") {
      errors.push("profileId must be a string.");
    } else if (!getComputeProfileById(rawProfileId as ScalingComputeProfileId)) {
      errors.push(
        `Invalid profileId "${rawProfileId}". Allowed: iaas-small, iaas-medium, iaas-large, paas.`
      );
    } else {
      profileId = rawProfileId as ScalingComputeProfileId;
    }
  }

  const parsedWorkload = parseUntrustedWorkloadPayload(rawWorkload);
  if (!parsedWorkload.data || parsedWorkload.errors.length > 0) {
    errors.push(...parsedWorkload.errors);
  }

  if (errors.length > 0 || !parsedWorkload.data) {
    const payload: ScalingApiError = {
      ok: false,
      error: "Scaling simulation input validation failed.",
      details: errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  try {
    const simulation = runScalingSimulation({
      projectName: parsedWorkload.data.projectName,
      hourlyTraffic: parsedWorkload.data.hourlyTraffic,
      storageGb: parsedWorkload.data.storageGb,
      dataTransferGb: parsedWorkload.data.dataTransferGb,
      profileId,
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
      workload: parsedWorkload.data,
      simulation,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    logSafeServerError("POST /api/scaling-simulation", err);
    const payload: ScalingApiError = {
      ok: false,
      error: "Unable to run elastic scaling simulation right now.",
    };
    return NextResponse.json(payload, { status: 500 });
  }
}
