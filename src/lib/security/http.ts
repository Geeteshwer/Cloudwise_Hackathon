/**
 * Shared server-side security & safe error-handling utilities (Phase 8).
 *
 * Pure, dependency-free helpers designed for Next.js App Router API routes
 * running in Vercel serverless environments.
 */

export const MAX_JSON_BODY_BYTES = 64 * 1024; // 64 KB
export const MAX_PAGINATION_LIMIT = 100;
export const MAX_PAGINATION_OFFSET = 100_000;

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
} as const;

export type BoundedJsonResult =
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly status: 400 | 413; readonly error: string };

/**
 * Parses a JSON request body while enforcing a strict maximum byte limit
 * to guard serverless routes against oversized-payload abuse.
 */
export async function readBoundedJson(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES
): Promise<BoundedJsonResult> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: `Request payload is too large. Maximum allowed size is ${Math.round(
          maxBytes / 1024
        )} KB.`,
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Unable to read request body.",
    };
  }

  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `Request payload is too large. Maximum allowed size is ${Math.round(
        maxBytes / 1024
      )} KB.`,
    };
  }

  if (rawText.trim().length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Invalid JSON body. Request body cannot be empty.",
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Invalid JSON body. Please send a properly formatted JSON payload.",
    };
  }
}

/**
 * Clamps pagination query parameters safely to prevent unbounded reads.
 */
export function parsePaginationParams(
  rawLimit: string | null,
  rawOffset: string | null,
  defaultLimit = 20
): { limit: number; offset: number } {
  const parsedLimit = rawLimit !== null ? Number(rawLimit) : defaultLimit;
  const parsedOffset = rawOffset !== null ? Number(rawOffset) : 0;

  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(MAX_PAGINATION_LIMIT, Math.trunc(parsedLimit)))
    : defaultLimit;

  const offset = Number.isFinite(parsedOffset)
    ? Math.max(0, Math.min(MAX_PAGINATION_OFFSET, Math.trunc(parsedOffset)))
    : 0;

  return { limit, offset };
}

/**
 * Extracts only non-sensitive metadata (error type and SQL/driver error code)
 * from an unknown thrown value. Never returns raw SQL, bound parameters,
 * connection strings, or stack traces.
 */
export function extractSafeErrorSummary(err: unknown): {
  type: string;
  code: string;
} {
  if (!err || typeof err !== "object") {
    return { type: "UnknownError", code: "UNKNOWN" };
  }

  const record = err as {
    name?: unknown;
    code?: unknown;
    cause?: { code?: unknown; name?: unknown } | null;
  };

  const type =
    typeof record.name === "string" && record.name.length > 0
      ? record.name
      : "Error";

  const rawCode = record.code ?? record.cause?.code;
  const code =
    typeof rawCode === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(rawCode)
      ? rawCode
      : "UNKNOWN";

  return { type, code };
}

/**
 * Logs only safe error metadata server-side (no SQL text, params, or secrets).
 */
export function logSafeServerError(context: string, err: unknown): void {
  const summary = extractSafeErrorSummary(err);
  console.error(
    `[CloudWise] ${context} failed (type=${summary.type}, code=${summary.code})`
  );
}
