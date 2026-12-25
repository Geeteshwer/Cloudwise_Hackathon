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

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * GET /api/scenarios?limit=20&offset=0
 * Returns paginated summaries of saved scenarios from Neon PostgreSQL.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") ?? DEFAULT_LIMIT);
  const rawOffset = Number(searchParams.get("offset") ?? 0);

  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(MAX_LIMIT, Math.trunc(rawLimit)))
    : DEFAULT_LIMIT;
  const offset = Number.isFinite(rawOffset)
    ? Math.max(0, Math.trunc(rawOffset))
    : 0;

  try {
    const { items, total } = await listScenarioRecords({ limit, offset });
    const payload: ScenarioListResponse = {
      success: true,
      scenarios: items,
      total,
      limit,
      offset,
    };
    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    console.error(
      "GET /api/scenarios error:",
      err instanceof Error ? err.message : "Database error"
    );
    const payload: ScenarioApiError = {
      success: false,
      error: "Unable to load saved scenarios right now.",
    };
    return NextResponse.json(payload, { status: 500 });
  }
}

/**
 * POST /api/scenarios
 * Validates workload input server-side, runs Phase 3–5 engines deterministically,
 * persists workload + scenario to Neon PostgreSQL, and returns a shareable URL.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const payload: ScenarioApiError = {
      success: false,
      error: "Invalid JSON body. Please send a properly formatted JSON payload.",
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const parsed = parseSaveScenarioBody(body);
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
    return NextResponse.json(payload, { status: 201 });
  } catch (err) {
    if (err instanceof ScenarioEngineError) {
      const payload: ScenarioApiError = {
        success: false,
        error: err.message,
        details: err.details,
      };
      return NextResponse.json(payload, { status: 400 });
    }

    console.error(
      "POST /api/scenarios error:",
      err instanceof Error ? err.message : "Database error"
    );
    const payload: ScenarioApiError = {
      success: false,
      error: "Failed to save scenario to the database. Please try again.",
    };
    return NextResponse.json(payload, { status: 500 });
  }
}
