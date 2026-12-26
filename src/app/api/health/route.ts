import { NextResponse } from "next/server";
import { APP_INFO } from "@/config/app";
import { STUDENT_VARIANT } from "@/config/variant";
import { NO_STORE_HEADERS } from "@/lib/security/http";

/**
 * GET /api/health
 *
 * Confirms that the CloudWise backend API is running.
 * Returns structured JSON including application metadata, Problem Statement 2,
 * roll number suffix (64), variant mapping status, and git commit hash (when
 * provided by the hosting platform or environment).
 */
export async function GET() {
  const commitHash =
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.GIT_COMMIT_SHA ??
    process.env.GITHUB_SHA ??
    null;

  return NextResponse.json(
    {
      status: "ok",
      application: APP_INFO.name,
      version: APP_INFO.version,
      problemNumber: APP_INFO.problemNumber,
      rollNumberSuffix: STUDENT_VARIANT.rollNumberSuffix,
      variant: {
        isMapped: STUDENT_VARIANT.isMapped,
        statusLabel: STUDENT_VARIANT.statusLabel,
      },
      commitHash: commitHash ? commitHash.slice(0, 7) : "local-dev",
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
