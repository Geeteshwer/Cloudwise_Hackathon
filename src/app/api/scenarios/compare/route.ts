import { NextResponse } from "next/server";
import type { CompareApiError, CompareApiSuccess } from "@/types/compare";
import type { ScenarioDetail } from "@/types/scenario";
import { getScenarioDetailsByIds } from "@/lib/scenarios/service";
import {
  buildComparisonReport,
  validateComparisonSelection,
} from "@/lib/compare/compare-engine";
import { logSafeServerError, NO_STORE_HEADERS } from "@/lib/security/http";

/**
 * GET /api/scenarios/compare?ids=uuid1,uuid2[,uuid3,uuid4]
 *
 * Loads 2–4 unique saved scenarios from Neon PostgreSQL in a single
 * parameterized query and returns a deterministic comparison report.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const idsParam = searchParams.get("ids") ?? "";
  const rawIds = idsParam
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  const selection = validateComparisonSelection(rawIds);
  if (!selection.valid) {
    const payload: CompareApiError = {
      success: false,
      error: "Invalid scenario comparison request.",
      details: selection.errors,
    };
    return NextResponse.json(payload, { status: 400, headers: NO_STORE_HEADERS });
  }

  try {
    const results = await getScenarioDetailsByIds(selection.ids);

    const missingIds = results
      .filter((r) => r.detail === null)
      .map((r) => r.id);

    if (missingIds.length > 0) {
      const payload: CompareApiError = {
        success: false,
        error:
          missingIds.length === 1
            ? "One selected scenario could not be found (it may have been deleted)."
            : "Some selected scenarios could not be found (they may have been deleted).",
        missingIds,
      };
      return NextResponse.json(payload, { status: 404, headers: NO_STORE_HEADERS });
    }

    const scenarios = results
      .map((r) => r.detail)
      .filter((d): d is ScenarioDetail => d !== null);

    const report = buildComparisonReport(scenarios);

    const payload: CompareApiSuccess = {
      success: true,
      scenarios,
      report,
    };
    return NextResponse.json(payload, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    logSafeServerError("GET /api/scenarios/compare", err);
    const payload: CompareApiError = {
      success: false,
      error: "Unable to load comparison data from the database.",
    };
    return NextResponse.json(payload, { status: 500, headers: NO_STORE_HEADERS });
  }
}
