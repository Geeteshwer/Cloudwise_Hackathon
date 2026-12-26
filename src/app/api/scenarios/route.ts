import { NextResponse } from "next/server";
import type {
  SaveScenarioResponse,
  ScenarioApiError,
  ScenarioListResponse,
} from "@/types/scenario";
import { parseSaveScenarioBody } from "@/lib/scenarios/validation";
import {
  createScenarioRecord,
  listScenarioRecords,
  ScenarioEngineError,
} from "@/lib/scenarios/service";
import {
  logSafeServerError,
  NO_STORE_HEADERS,
  parsePaginationParams,
  readBoundedJson,
} from "@/lib/security/http";

/**
 * GET /api/scenarios?limit=20&offset=0
 * Returns bounded, paginated summaries of saved scenarios from Neon PostgreSQL.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const { limit, offset } = parsePaginationParams(
    searchParams.get("limit"),
    searchParams.get("offset")
  );

  try {
    const { items, total } = await listScenarioRecords({ limit, offset });
    const payload: ScenarioListResponse = {
      success: true,
      scenarios: items,
      total,
      limit,
      offset,
    };
    return NextResponse.json(payload, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    logSafeServerError("GET /api/scenarios", err);
    const payload: ScenarioApiError = {
      success: false,
      error: "Unable to load saved scenarios right now.",
    };
    return NextResponse.json(payload, { status: 500, headers: NO_STORE_HEADERS });
  }
}

/**
 * POST /api/scenarios
 * Accepts a bounded JSON body, validates server-side, recomputes Phase 3–5
 * results deterministically, and persists to Neon PostgreSQL.
 */
export async function POST(request: Request) {
  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) {
    const payload: ScenarioApiError = {
      success: false,
      error: bodyResult.error,
    };
    return NextResponse.json(payload, { status: bodyResult.status });
  }

  const parsed = parseSaveScenarioBody(bodyResult.data);
  if (!parsed.data || parsed.errors.length > 0) {
    const payload: ScenarioApiError = {
      success: false,
      error: "Scenario validation failed.",
      details: parsed.errors,
    };
    return NextResponse.json(payload, { status: 400 });
  }

  try {
    const saved = await createScenarioRecord(parsed.data);
    const payload: SaveScenarioResponse = {
      success: true,
      scenarioId: saved.id,
      scenarioUrl: `/scenario/${saved.id}`,
      createdAt: saved.createdAt.toISOString(),
    };
    return NextResponse.json(payload, { status: 201, headers: NO_STORE_HEADERS });
  } catch (err) {
    if (err instanceof ScenarioEngineError) {
      const payload: ScenarioApiError = {
        success: false,
        error: err.message,
        details: err.details,
      };
      return NextResponse.json(payload, { status: 400 });
    }

    logSafeServerError("POST /api/scenarios", err);
    const payload: ScenarioApiError = {
      success: false,
      error: "Failed to save scenario to the database. Please try again.",
    };
    return NextResponse.json(payload, { status: 500, headers: NO_STORE_HEADERS });
  }
}
