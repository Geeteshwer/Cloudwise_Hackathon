import { NextResponse } from "next/server";
import type { ScenarioApiError } from "@/types/scenario";
import { isValidUuid } from "@/lib/scenarios/validation";
import {
  deleteScenarioRecordById,
  getScenarioDetailById,
} from "@/lib/scenarios/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/scenarios/[id]
 * Returns the complete saved scenario record from Neon PostgreSQL.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    const payload: ScenarioApiError = {
      success: false,
      error: "Invalid scenario ID format. Expected a valid UUID.",
    };
    return NextResponse.json(payload, { status: 400 });
  }

  try {
    const scenario = await getScenarioDetailById(id.trim());
    if (!scenario) {
      const payload: ScenarioApiError = {
        success: false,
        error: "Scenario not found.",
      };
      return NextResponse.json(payload, { status: 404 });
    }

    return NextResponse.json({ success: true, scenario }, { status: 200 });
  } catch (err) {
    console.error(
      "GET /api/scenarios/[id] error:",
      err instanceof Error ? err.message : "Database error"
    );
    const payload: ScenarioApiError = {
      success: false,
      error: "Unable to retrieve scenario right now.",
    };
    return NextResponse.json(payload, { status: 500 });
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
    return NextResponse.json(payload, { status: 400 });
  }

  try {
    const deleted = await deleteScenarioRecordById(id.trim());
    if (!deleted) {
      const payload: ScenarioApiError = {
        success: false,
        error: "Scenario not found.",
      };
      return NextResponse.json(payload, { status: 404 });
    }

    return NextResponse.json(
      { success: true, deletedId: id.trim() },
      { status: 200 }
    );
  } catch (err) {
    console.error(
      "DELETE /api/scenarios/[id] error:",
      err instanceof Error ? err.message : "Database error"
    );
    const payload: ScenarioApiError = {
      success: false,
      error: "Unable to delete scenario right now.",
    };
    return NextResponse.json(payload, { status: 500 });
  }
}
