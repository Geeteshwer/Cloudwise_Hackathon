import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WorkloadInput } from "@/types/workload";
import { WORKLOAD_TEMPLATES } from "@/lib/templates/workload-templates";
import {
  generateCloudRecommendation,
  recommendDeploymentModel,
  recommendServiceModel,
} from "@/lib/recommendation/recommendation-engine";

function makeBaseInput(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    projectName: "Test Workload",
    users: 1000,
    avgRps: 50,
    peakRps: 120,
    storageGb: 100,
    dataTransferGb: 200,
    requiresOsControl: false,
    mustStayOnCampus: false,
    applicationApproach: "custom-app",
    usesPublicCloudResources: true,
    sharedByCommonOrgGroup: false,
    workloadType: "web-app",
    templateId: "custom",
    hourlyTraffic: Array.from({ length: 24 }, () => 50),
    ...overrides,
  };
}

describe("CloudWise Phase 3 — Recommendation Engine", () => {
  describe("Service models (IaaS, PaaS, SaaS)", () => {
    it("recommends SaaS for an existing complete software product without OS control", () => {
      const result = recommendServiceModel(
        makeBaseInput({
          applicationApproach: "existing-software",
          requiresOsControl: false,
          workloadType: "saas-product",
        })
      );

      assert.equal(result.model, "SaaS");
      assert.equal(result.matchedRuleId, "S2");
      assert.equal(result.alternatives.length, 2);
      assert.deepEqual(
        result.alternatives.map((a) => a.model).sort(),
        ["IaaS", "PaaS"]
      );
      assert.ok(result.assumptions.length > 0);
      assert.ok(result.advantages.length > 0);
      assert.ok(result.tradeoffs.length > 0);
      assert.equal(result.conflicts.length, 0);
    });

    it("recommends PaaS for a custom application without OS control", () => {
      const result = recommendServiceModel(
        makeBaseInput({
          applicationApproach: "custom-app",
          requiresOsControl: false,
        })
      );

      assert.equal(result.model, "PaaS");
      assert.equal(result.matchedRuleId, "S3");
      assert.deepEqual(
        result.alternatives.map((a) => a.model).sort(),
        ["IaaS", "SaaS"]
      );
      assert.equal(result.conflicts.length, 0);
    });

    it("recommends IaaS when direct infrastructure/OS control is requested", () => {
      const result = recommendServiceModel(
        makeBaseInput({
          applicationApproach: "infrastructure-control",
          requiresOsControl: true,
        })
      );

      assert.equal(result.model, "IaaS");
      assert.equal(result.matchedRuleId, "S1");
      assert.deepEqual(
        result.alternatives.map((a) => a.model).sort(),
        ["PaaS", "SaaS"]
      );
      assert.equal(result.conflicts.length, 0);
    });
  });

  describe("Deployment models (Public, Private, Hybrid, Community)", () => {
    it("recommends Public Cloud for general workloads", () => {
      const result = recommendDeploymentModel(
        makeBaseInput({
          mustStayOnCampus: false,
          usesPublicCloudResources: true,
          sharedByCommonOrgGroup: false,
        })
      );

      assert.equal(result.model, "Public Cloud");
      assert.equal(result.matchedRuleId, "D4");
      assert.equal(result.alternatives.length, 3);
      assert.ok(result.assumptions.length > 0);
    });

    it("recommends Private Cloud for strict campus-only workloads", () => {
      const result = recommendDeploymentModel(
        makeBaseInput({
          mustStayOnCampus: true,
          usesPublicCloudResources: false,
          sharedByCommonOrgGroup: false,
        })
      );

      assert.equal(result.model, "Private Cloud");
      assert.equal(result.matchedRuleId, "D2");
      assert.equal(result.alternatives.length, 3);
      assert.ok(result.assumptions.length > 0);
    });

    it("recommends Hybrid Cloud when campus residency AND public cloud resources are both required", () => {
      const result = recommendDeploymentModel(
        makeBaseInput({
          mustStayOnCampus: true,
          usesPublicCloudResources: true,
          sharedByCommonOrgGroup: false,
        })
      );

      assert.equal(result.model, "Hybrid Cloud");
      assert.equal(result.matchedRuleId, "D1");
      assert.equal(result.alternatives.length, 3);
      assert.ok(result.assumptions.length > 0);
    });

    it("recommends Community Cloud when shared by organisations with common compliance requirements", () => {
      const result = recommendDeploymentModel(
        makeBaseInput({
          mustStayOnCampus: false,
          usesPublicCloudResources: false,
          sharedByCommonOrgGroup: true,
        })
      );

      assert.equal(result.model, "Community Cloud");
      assert.equal(result.matchedRuleId, "D3");
      assert.equal(result.alternatives.length, 3);
      assert.ok(result.assumptions.length > 0);
    });
  });

  describe("Conflicting input combinations & precedence", () => {
    it("gives OS control precedence (IaaS) over existing software (SaaS) and emits warning", () => {
      const result = generateCloudRecommendation(
        makeBaseInput({
          applicationApproach: "existing-software",
          requiresOsControl: true,
        })
      );

      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(result.serviceModel.model, "IaaS");
      assert.equal(result.serviceModel.matchedRuleId, "S1");
      assert.equal(result.serviceModel.conflicts.length, 1);
      assert.equal(result.serviceModel.conflicts[0].severity, "warning");
    });

    it("upgrades custom app to IaaS when OS control is required", () => {
      const result = recommendServiceModel(
        makeBaseInput({
          applicationApproach: "custom-app",
          requiresOsControl: true,
        })
      );

      assert.equal(result.model, "IaaS");
      assert.equal(result.conflicts.length, 1);
      assert.equal(result.conflicts[0].id, "service-conflict-custom-os");
    });

    it("keeps IaaS when infrastructure-control approach is paired with requiresOsControl=false", () => {
      const result = recommendServiceModel(
        makeBaseInput({
          applicationApproach: "infrastructure-control",
          requiresOsControl: false,
        })
      );

      assert.equal(result.model, "IaaS");
      assert.equal(result.conflicts.length, 1);
      assert.equal(
        result.conflicts[0].id,
        "service-conflict-approach-vs-os-flag"
      );
    });

    it("gives Private Cloud precedence over Community Cloud under strict campus-only policy", () => {
      const result = recommendDeploymentModel(
        makeBaseInput({
          mustStayOnCampus: true,
          usesPublicCloudResources: false,
          sharedByCommonOrgGroup: true,
        })
      );

      assert.equal(result.model, "Private Cloud");
      assert.equal(result.conflicts.length, 1);
      assert.equal(result.conflicts[0].severity, "warning");
    });

    it("gives Hybrid Cloud precedence when campus, public cloud, and shared org flags are all true", () => {
      const result = recommendDeploymentModel(
        makeBaseInput({
          mustStayOnCampus: true,
          usesPublicCloudResources: true,
          sharedByCommonOrgGroup: true,
        })
      );

      assert.equal(result.model, "Hybrid Cloud");
      assert.equal(result.conflicts.length, 1);
      assert.equal(result.conflicts[0].id, "deploy-conflict-hybrid-community");
    });

    it("flags a cross-model warning for SaaS + Private Cloud", () => {
      const result = generateCloudRecommendation(
        makeBaseInput({
          applicationApproach: "existing-software",
          requiresOsControl: false,
          mustStayOnCampus: true,
          usesPublicCloudResources: false,
        })
      );

      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(result.serviceModel.model, "SaaS");
      assert.equal(result.deploymentModel.model, "Private Cloud");
      assert.equal(result.crossModelNotes.length, 1);
      assert.equal(result.crossModelNotes[0].severity, "warning");
    });

    it("flags cross-model info notes for SaaS + Hybrid and SaaS + Community", () => {
      const hybrid = generateCloudRecommendation(
        makeBaseInput({
          applicationApproach: "existing-software",
          requiresOsControl: false,
          mustStayOnCampus: true,
          usesPublicCloudResources: true,
        })
      );
      assert.equal(hybrid.ok, true);
      if (hybrid.ok) {
        assert.equal(hybrid.crossModelNotes[0].id, "cross-saas-hybrid");
      }

      const community = generateCloudRecommendation(
        makeBaseInput({
          applicationApproach: "existing-software",
          requiresOsControl: false,
          mustStayOnCampus: false,
          usesPublicCloudResources: false,
          sharedByCommonOrgGroup: true,
        })
      );
      assert.equal(community.ok, true);
      if (community.ok) {
        assert.equal(community.crossModelNotes[0].id, "cross-saas-community");
      }
    });
  });

  describe("Missing or invalid inputs", () => {
    it("returns ok:false for null or non-object input", () => {
      const result = generateCloudRecommendation(null as unknown as WorkloadInput);
      assert.equal(result.ok, false);
      if (!result.ok) assert.ok(result.errors.length > 0);
    });

    it("rejects empty projectName, zero/decimal users, NaN, peak < avg, and invalid approach", () => {
      const result = generateCloudRecommendation(
        makeBaseInput({
          projectName: "   ",
          users: 0,
          avgRps: 200,
          peakRps: 100,
          storageGb: Number.NaN,
          applicationApproach: "invalid" as WorkloadInput["applicationApproach"],
        })
      );

      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.ok(result.errors.length >= 5);
    });

    it("rejects missing boolean flags", () => {
      const bad = makeBaseInput() as unknown as Record<string, unknown>;
      delete bad.sharedByCommonOrgGroup;
      delete bad.usesPublicCloudResources;
      const result = generateCloudRecommendation(bad as unknown as WorkloadInput);
      assert.equal(result.ok, false);
    });
  });

  describe("Determinism & template compatibility", () => {
    it("produces deeply identical output when called multiple times with the same input", () => {
      const input = makeBaseInput();
      const first = generateCloudRecommendation(input);
      const second = generateCloudRecommendation(input);
      assert.deepEqual(first, second);
    });

    it("successfully evaluates all 5 Phase 2 workload templates", () => {
      assert.equal(WORKLOAD_TEMPLATES.length, 5);
      for (const template of WORKLOAD_TEMPLATES) {
        const result = generateCloudRecommendation(template.sample);
        assert.equal(result.ok, true, `Template ${template.id} failed`);
      }
    });
  });
});
