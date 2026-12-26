import { NextResponse } from "next/server";
import type { EstimateApiError, EstimateApiSuccess } from "@/types/cost";
import { parseUntrustedWorkloadPayload } from "@/lib/scenarios/validation";
import { generateCloudRecommendation } from "@/lib/recommendation/recommendation-engine";
import { calculateMonthlyCosts } from "@/lib/cost/cost-engine";
import { logSafeServerError, readBoundedJson } from "@/lib/security/http";

/**
 * POST /api/estimate
 *
 * Accepts a bounded WorkloadInput JSON payload, validates it server-side
 * using the shared validator, runs Phase 3 recommendation and Phase 4 cost
 * engines, and returns a structured JSON response.
 */
export async function POST(request: Request) {
  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) {
    const payload: EstimateApiError = {
      ok: false,
      error: bodyResult.error,
    };
    return NextResponse.json(payload, { status: bodyResult.status });
  }

  const parsed = parseUntrustedWorkloadPayload(bodyResult.data);
  if (!parsed.data || parsed.errors.length > 0) {
    const payload: EstimateApiError = {
      ok: false,
      error: "Workload input validation failed.",
      details: parsed.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  try {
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
  } catch (err) {
    logSafeServerError("POST /api/estimate", err);
    const payload: EstimateApiError = {
      ok: false,
      error: "Unable to calculate workload estimate right now.",
    };
    return NextResponse.json(payload, { status: 500 });
  }
}
