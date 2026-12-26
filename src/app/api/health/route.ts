import { NextResponse } from "next/server";
import { buildHealthPayload } from "@/lib/health/build-health-payload";
import { NO_STORE_HEADERS } from "@/lib/security/http";

/**
 * GET /api/health
 *
 * Confirms that the CloudWise backend API is running.
 * Returns the required evaluation fields (roll_no, problem, full commit SHA)
 * alongside all existing dashboard fields without leaking secrets.
 */
export async function GET() {
  const result = buildHealthPayload({
    NODE_ENV: process.env.NODE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    STUDENT_ROLL_NO: process.env.STUDENT_ROLL_NO,
    VERCEL_GIT_COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA,
    GIT_COMMIT_SHA: process.env.GIT_COMMIT_SHA,
    GITHUB_SHA: process.env.GITHUB_SHA,
  });

  return NextResponse.json(result.body, {
    status: result.statusCode,
    headers: NO_STORE_HEADERS,
  });
}
