import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildHealthPayload } from "@/lib/health/build-health-payload";

const FULL_SHA = "fffa590123456789abcdef0123456789abcdef01";
const ROLL_NO = "2500321540064";
const FIXED_TIME = "2026-12-26T16:30:00.000Z";

describe("GET /api/health payload builder", () => {
  it("returns required roll_no, numeric problem=2, full commit SHA, and all legacy fields in production", () => {
    const result = buildHealthPayload(
      {
        NODE_ENV: "production",
        VERCEL_ENV: "production",
        STUDENT_ROLL_NO: ROLL_NO,
        VERCEL_GIT_COMMIT_SHA: FULL_SHA,
      },
      FIXED_TIME
    );

    assert.equal(result.statusCode, 200);
    assert.equal(result.body.status, "ok");
    if (result.statusCode !== 200) return;

    // Required assignment fields
    assert.equal(result.body.roll_no, ROLL_NO);
    assert.equal(result.body.problem, 2);
    assert.equal(typeof result.body.problem, "number");
    assert.equal(result.body.commit, FULL_SHA);
    assert.equal(result.body.commit.length, 40);
    assert.notEqual(result.body.commit, "local-dev");

    // Existing legacy / dashboard fields preserved
    assert.equal(result.body.application, "CloudWise");
    assert.equal(result.body.version, "0.1.0");
    assert.equal(result.body.problemNumber, 2);
    assert.equal(result.body.rollNumberSuffix, "64");
    assert.deepEqual(result.body.variant, {
      isMapped: false,
      statusLabel: "Awaiting official mapping for suffix 64",
    });
    assert.equal(result.body.commitHash, FULL_SHA.slice(0, 7));
    assert.equal(result.body.timestamp, FIXED_TIME);

    // Ensure no unexpected secret keys appear in the serialized response
    const serialized = JSON.stringify(result.body);
    assert.equal(serialized.includes("DATABASE_URL"), false);
    assert.equal(serialized.includes("postgresql://"), false);
  });

  it("supports GIT_COMMIT_SHA and GITHUB_SHA fallbacks in order when VERCEL_GIT_COMMIT_SHA is absent", () => {
    const shaFromGit = "1111111111222222222233333333334444444444";
    const shaFromGh = "5555555555666666666677777777778888888888";

    const r1 = buildHealthPayload({
      NODE_ENV: "production",
      STUDENT_ROLL_NO: ROLL_NO,
      GIT_COMMIT_SHA: shaFromGit,
      GITHUB_SHA: shaFromGh,
    });
    assert.equal(r1.statusCode, 200);
    if (r1.statusCode === 200) {
      assert.equal(r1.body.commit, shaFromGit);
    }

    const r2 = buildHealthPayload({
      NODE_ENV: "production",
      STUDENT_ROLL_NO: ROLL_NO,
      GITHUB_SHA: shaFromGh,
    });
    assert.equal(r2.statusCode, 200);
    if (r2.statusCode === 200) {
      assert.equal(r2.body.commit, shaFromGh);
    }
  });

  it("returns HTTP 503 instead of local-dev or empty values when production metadata is missing", () => {
    const missingBoth = buildHealthPayload(
      { NODE_ENV: "production", VERCEL_ENV: "production" },
      FIXED_TIME
    );
    assert.equal(missingBoth.statusCode, 503);
    if (missingBoth.statusCode === 503) {
      assert.equal(missingBoth.body.status, "error");
      assert.deepEqual(missingBoth.body.missing, [
        "STUDENT_ROLL_NO",
        "VERCEL_GIT_COMMIT_SHA",
      ]);
      assert.equal(missingBoth.body.problem, 2);
      assert.equal(JSON.stringify(missingBoth.body).includes("local-dev"), false);
    }

    const literalLocalDev = buildHealthPayload({
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      STUDENT_ROLL_NO: ROLL_NO,
      VERCEL_GIT_COMMIT_SHA: "local-dev",
    });
    assert.equal(literalLocalDev.statusCode, 503);
    if (literalLocalDev.statusCode === 503) {
      assert.deepEqual(literalLocalDev.body.missing, ["VERCEL_GIT_COMMIT_SHA"]);
    }
  });

  it("allows local-dev fallback strictly outside production environments", () => {
    const devResult = buildHealthPayload({ NODE_ENV: "development" }, FIXED_TIME);
    assert.equal(devResult.statusCode, 200);
    if (devResult.statusCode === 200) {
      assert.equal(devResult.body.commit, "local-dev");
      assert.equal(devResult.body.commitHash, "local-dev");
      assert.equal(devResult.body.roll_no, null);
      assert.equal(devResult.body.problem, 2);
    }
  });
});
