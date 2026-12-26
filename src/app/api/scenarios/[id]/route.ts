import { NextResponse } from "next/server";
import type { ScenarioApiError } from "@/types/scenario";
import { isValidUuid } from "@/lib/scenarios/validation";
import {
  deleteScenarioRecordById,
  getScenarioDetailById,
} from "@/lib/scenarios/service";
import { logSafeServerError, NO_STORE_HEADERS } from "@/lib/security/http";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/scenarios/[id]
 * Returns the complete saved scenario record from Neon PostgreSQL.
 * Note: Saved scenarios are publicly readable by anyone who holds the UUID link.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    const payload: ScenarioApiError = {
      success: false,
      error: "Invalid scenario ID format. Expected a valid UUID.",
    };
    return NextResponse.json(payload, { status: 400, headers: NO_STORE_HEADERS });
  }

  try {
    const scenario = await getScenarioDetailById(id.trim());
    if (!scenario) {
      const payload: ScenarioApiError = {
        success: false,
        error: "Scenario not found.",
      };
      return NextResponse.json(payload, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json(
      { success: true, scenario },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    logSafeServerError("GET /api/scenarios/[id]", err);
    const payload: ScenarioApiError = {
      success: false,
      error: "Unable to retrieve scenario right now.",
    };
    return NextResponse.json(payload, { status: 500, headers: NO_STORE_HEADERS });
  }
}

/**
 * DELETE /api/scenarios/[id]
 * Deletes the saved scenario and cleans up its orphaned workload record.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    const payload: ScenarioApiError = {
      success: false,
      error: "Invalid scenario ID format. Expected a valid UUID.",
    };
    return NextResponse.json(payload, { status: 400, headers: NO_STORE_HEADERS });
  }

  try {
    const deleted = await deleteScenarioRecordById(id.trim());
    if (!deleted) {
      const payload: ScenarioApiError = {
        success: false,
        error: "Scenario not found.",
      };
      return NextResponse.json(payload, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json(
      { success: true, deletedId: id.trim() },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    logSafeServerError("DELETE /api/scenarios/[id]", err);
    const payload: ScenarioApiError = {
      success: false,
      error: "Unable to delete scenario right now.",
    };
    return NextResponse.json(payload, { status: 500, headers: NO_STORE_HEADERS });
  }
}
