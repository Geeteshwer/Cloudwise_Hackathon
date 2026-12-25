import { NextResponse } from "next/server";
import type { CompareApiError, CompareApiSuccess } from "@/types/compare";
import type { ScenarioDetail } from "@/types/scenario";
import { getScenarioDetailById } from "@/lib/scenarios/service";
import {
  buildComparisonReport,
  validateComparisonSelection,
} from "@/lib/compare/compare-engine";

/**
 * GET /api/scenarios/compare?ids=uuid1,uuid2[,uuid3,uuid4]
 *
 * Loads 2–4 unique saved scenarios directly from Neon PostgreSQL using the
 * existing Phase 6 scenario service and builds a deterministic comparison report.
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
    return NextResponse.json(payload, { status: 400 });
  }

  try {
    const results = await Promise.all(
      selection.ids.map(async (id) => ({
        id,
        detail: await getScenarioDetailById(id),
      }))
    );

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
      return NextResponse.json(payload, { status: 404 });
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
    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    console.error(
      "GET /api/scenarios/compare error:",
      err instanceof Error ? err.message : "Database error"
    );
    const payload: CompareApiError = {
      success: false,
      error: "Unable to load comparison data from the database.",
    };
    return NextResponse.json(payload, { status: 500 });
  }
}
