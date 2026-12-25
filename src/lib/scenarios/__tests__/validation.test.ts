import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isValidUuid,
  parseSaveScenarioBody,
} from "@/lib/scenarios/validation";
import { WORKLOAD_TEMPLATES } from "@/lib/templates/workload-templates";

describe("CloudWise Phase 6 — Scenario Validation", () => {
  it("validates RFC UUID strings strictly", () => {
    assert.equal(isValidUuid("550e8400-e29b-41d4-a716-446655440000"), true);
    assert.equal(isValidUuid("not-a-uuid"), false);
    assert.equal(isValidUuid("12345"), false);
    assert.equal(isValidUuid(""), false);
    assert.equal(isValidUuid(null), false);
    assert.equal(isValidUuid("550e8400-e29b-41d4-a716-44665544000g"), false);
  });

  it("accepts a valid save scenario payload with optional description and computeProfileId", () => {
    const workload = WORKLOAD_TEMPLATES[1].sample;
    const parsed = parseSaveScenarioBody({
      title: "Peak Food Delivery Run",
      description: "Exam weekend dinner surge",
      workload,
      computeProfileId: "iaas-small",
    });

    assert.equal(parsed.errors.length, 0);
    assert.ok(parsed.data);
    assert.equal(parsed.data.title, "Peak Food Delivery Run");
    assert.equal(parsed.data.description, "Exam weekend dinner surge");
    assert.equal(parsed.data.computeProfileId, "iaas-small");
  });

  it("defaults title to workload projectName when omitted", () => {
    const workload = WORKLOAD_TEMPLATES[0].sample;
    const parsed = parseSaveScenarioBody({ workload });
    assert.equal(parsed.errors.length, 0);
    assert.equal(parsed.data?.title, workload.projectName);
    assert.equal(parsed.data?.description, null);
  });

  it("rejects invalid body, blank title, bad computeProfileId, and invalid workload", () => {
    assert.ok(parseSaveScenarioBody(null).errors.length > 0);
    assert.ok(parseSaveScenarioBody([]).errors.length > 0);
    assert.ok(
      parseSaveScenarioBody({
        title: "   ",
        workload: WORKLOAD_TEMPLATES[0].sample,
      }).errors.length > 0
    );
    assert.ok(
      parseSaveScenarioBody({
        workload: WORKLOAD_TEMPLATES[0].sample,
        computeProfileId: "fake-tier",
      }).errors.length > 0
    );
    assert.ok(
      parseSaveScenarioBody({
        workload: { ...WORKLOAD_TEMPLATES[0].sample, users: 0 },
      }).errors.length > 0
    );
  });
});
