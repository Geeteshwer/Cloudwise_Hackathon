import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractSafeErrorSummary,
  parsePaginationParams,
  readBoundedJson,
} from "@/lib/security/http";

describe("CloudWise Phase 8 — Security HTTP Utilities", () => {
  it("parses valid JSON bodies within size limits", async () => {
    const req = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hello: "world" }),
    });
    const res = await readBoundedJson(req, 1024);
    assert.equal(res.ok, true);
    if (res.ok) assert.deepEqual(res.data, { hello: "world" });
  });

  it("rejects empty and malformed JSON bodies with HTTP 400", async () => {
    const emptyReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: "   ",
    });
    const emptyRes = await readBoundedJson(emptyReq);
    assert.equal(emptyRes.ok, false);
    if (!emptyRes.ok) assert.equal(emptyRes.status, 400);

    const badReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: "{bad json",
    });
    const badRes = await readBoundedJson(badReq);
    assert.equal(badRes.ok, false);
    if (!badRes.ok) assert.equal(badRes.status, 400);
  });

  it("rejects oversized payloads by Content-Length and actual byte length with HTTP 413", async () => {
    const bigHeaderReq = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "Content-Length": "999999" },
      body: JSON.stringify({ a: 1 }),
    });
    const headerRes = await readBoundedJson(bigHeaderReq, 1024);
    assert.equal(headerRes.ok, false);
    if (!headerRes.ok) assert.equal(headerRes.status, 413);

    const bigBody = JSON.stringify({ pad: "x".repeat(2048) });
    const bigBodyReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: bigBody,
    });
    const bodyRes = await readBoundedJson(bigBodyReq, 1024);
    assert.equal(bodyRes.ok, false);
    if (!bodyRes.ok) assert.equal(bodyRes.status, 413);
  });

  it("clamps pagination parameters to safe bounds", () => {
    assert.deepEqual(parsePaginationParams(null, null), { limit: 20, offset: 0 });
    assert.deepEqual(parsePaginationParams("9999", "-10"), { limit: 100, offset: 0 });
    assert.deepEqual(parsePaginationParams("0", "999999999"), {
      limit: 1,
      offset: 100000,
    });
    assert.deepEqual(parsePaginationParams("NaN", "Infinity"), {
      limit: 20,
      offset: 0,
    });
  });

  it("never leaks raw SQL queries, params, or secrets in safe error summaries", () => {
    const err = Object.assign(
      new Error("Failed query: SELECT * FROM secrets WHERE password = 'abc'"),
      { name: "DatabaseError", cause: { code: "22P02" } }
    );
    const summary = extractSafeErrorSummary(err);
    assert.equal(summary.type, "DatabaseError");
    assert.equal(summary.code, "22P02");
    assert.equal(JSON.stringify(summary).includes("SELECT"), false);
    assert.equal(JSON.stringify(summary).includes("abc"), false);

    // Rejects weird/unsafe error code strings
    const weird = { name: "Error", code: "postgres://user:pass@host" };
    assert.equal(extractSafeErrorSummary(weird).code, "UNKNOWN");
  });
});
