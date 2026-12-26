import { APP_INFO } from "@/config/app";
import { STUDENT_VARIANT } from "@/config/variant";

export interface HealthEnv {
  readonly NODE_ENV?: string;
  readonly VERCEL_ENV?: string;
  readonly STUDENT_ROLL_NO?: string;
  readonly VERCEL_GIT_COMMIT_SHA?: string;
  readonly GIT_COMMIT_SHA?: string;
  readonly GITHUB_SHA?: string;
}

export interface HealthSuccessPayload {
  readonly status: "ok";
  readonly application: string;
  readonly version: string;
  readonly roll_no: string | null;
  readonly problem: number;
  readonly commit: string;
  readonly problemNumber: number;
  readonly rollNumberSuffix: string;
  readonly variant: {
    readonly isMapped: boolean;
    readonly statusLabel: string;
  };
  readonly commitHash: string;
  readonly timestamp: string;
}

export interface HealthConfigErrorPayload {
  readonly status: "error";
  readonly error: string;
  readonly missing: readonly string[];
  readonly application: string;
  readonly version: string;
  readonly problem: number;
  readonly problemNumber: number;
  readonly rollNumberSuffix: string;
  readonly timestamp: string;
}

export type HealthResult =
  | { readonly statusCode: 200; readonly body: HealthSuccessPayload }
  | { readonly statusCode: 503; readonly body: HealthConfigErrorPayload };

function normalizeNonEmpty(value: string | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Builds the GET /api/health JSON payload purely from allowed metadata and
 * explicitly passed environment variables.
 *
 * - Preserves all legacy dashboard fields (status, application, version,
 *   problemNumber, rollNumberSuffix, variant, commitHash, timestamp).
 * - Adds required evaluation fields: roll_no, problem (numeric 2), commit (full SHA).
 * - Never returns "local-dev" or empty values in production; fails safely with
 *   HTTP 503 naming only the missing variable key(s), never secret values.
 */
export function buildHealthPayload(
  env: HealthEnv,
  timestamp: string = new Date().toISOString()
): HealthResult {
  const isProduction =
    env.VERCEL_ENV === "production" || env.NODE_ENV === "production";

  const rollNo = normalizeNonEmpty(env.STUDENT_ROLL_NO);
  const rawCommit =
    normalizeNonEmpty(env.VERCEL_GIT_COMMIT_SHA) ??
    normalizeNonEmpty(env.GIT_COMMIT_SHA) ??
    normalizeNonEmpty(env.GITHUB_SHA);

  const validCommit =
    rawCommit && rawCommit.toLowerCase() !== "local-dev" ? rawCommit : null;

  if (isProduction) {
    const missing: string[] = [];
    if (!rollNo) {
      missing.push("STUDENT_ROLL_NO");
    }
    if (!validCommit) {
      missing.push("VERCEL_GIT_COMMIT_SHA");
    }

    if (missing.length > 0) {
      return {
        statusCode: 503,
        body: {
          status: "error",
          error:
            "Required production health metadata is unavailable. Verify server environment configuration.",
          missing,
          application: APP_INFO.name,
          version: APP_INFO.version,
          problem: APP_INFO.problemNumber,
          problemNumber: APP_INFO.problemNumber,
          rollNumberSuffix: STUDENT_VARIANT.rollNumberSuffix,
          timestamp,
        },
      };
    }
  }

  const commit = validCommit ?? "local-dev";
  const shortHash = validCommit ? validCommit.slice(0, 7) : "local-dev";

  return {
    statusCode: 200,
    body: {
      status: "ok",
      application: APP_INFO.name,
      version: APP_INFO.version,
      roll_no: rollNo,
      problem: APP_INFO.problemNumber,
      commit,
      problemNumber: APP_INFO.problemNumber,
      rollNumberSuffix: STUDENT_VARIANT.rollNumberSuffix,
      variant: {
        isMapped: STUDENT_VARIANT.isMapped,
        statusLabel: STUDENT_VARIANT.statusLabel,
      },
      commitHash: shortHash,
      timestamp,
    },
  };
}
