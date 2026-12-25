import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildComparisonReport,
  validateComparisonSelection,
} from "@/lib/compare/compare-engine";
import { generateCloudRecommendation } from "@/lib/recommendation/recommendation-engine";
import { calculateMonthlyCosts } from "@/lib/cost/cost-engine";
import { runScalingSimulation } from "@/lib/scaling/scaling-engine";
import { WORKLOAD_TEMPLATES } from "@/lib/templates/workload-templates";
import type { ScenarioDetail } from "@/types/scenario";

const ID_1 = "11111111-1111-4111-8111-111111111111";
const ID_2 = "22222222-2222-4222-8222-222222222222";
const ID_3 = "33333333-3333-4333-8333-333333333333";
const ID_4 = "44444444-4444-4444-8444-444444444444";
const ID_5 = "55555555-5555-4555-8555-555555555555";

function makeScenario(id: string, title: string, templateIndex: number): ScenarioDetail {
  const workload = WORKLOAD_TEMPLATES[templateIndex].sample;
  const recommendation = generateCloudRecommendation(workload);
  const costComparison = calculateMonthlyCosts(workload);
  const scalingSimulation = runScalingSimulation({
    projectName: workload.projectName,
    hourlyTraffic: workload.hourlyTraffic,
    storageGb: workload.storageGb,
    dataTransferGb: workload.dataTransferGb,
  });
  assert.equal(recommendation.ok && costComparison.ok && scalingSimulation.ok, true);
  if (!recommendation.ok || !costComparison.ok || !scalingSimulation.ok) {
    throw new Error("Fixture generation failed");
  }

  return {
    id,
    title,
    description: null,
    workloadId: id,
    workload,
    recommendation,
    costComparison,
    scalingSimulation,
    computeProfileId: scalingSimulation.computeProfile.id,
    createdAt: "2026-12-25T10:00:00.000Z",
    updatedAt: "2026-12-25T10:00:00.000Z",
  };
}

describe("CloudWise Phase 7 — Scenario Comparison Engine", () => {
  it("accepts 2 to 4 unique valid UUIDs", () => {
    assert.equal(validateComparisonSelection([ID_1, ID_2]).valid, true);
    assert.equal(
      validateComparisonSelection([ID_1, ID_2, ID_3, ID_4]).valid,
      true
    );
  });

  it("rejects fewer than 2, more than 4, duplicates, and invalid UUIDs", () => {
    assert.equal(validateComparisonSelection([ID_1]).valid, false);
    assert.equal(
      validateComparisonSelection([ID_1, ID_2, ID_3, ID_4, ID_5]).valid,
      false
    );
    const dup = validateComparisonSelection([ID_1, ID_1]);
    assert.equal(dup.valid, false);
    assert.ok(dup.errors.some((e) => e.toLowerCase().includes("duplicate")));

    const bad = validateComparisonSelection([ID_1, "not-a-uuid"]);
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.some((e) => e.toLowerCase().includes("invalid")));
  });

  it("identifies cheapest option, cost efficiency, SLA leader, scaling savings leader, and split decision", () => {
    const s1 = makeScenario(ID_1, "College ERP", 0);
    const s2 = makeScenario(ID_2, "Food Delivery", 1);
    const report = buildComparisonReport([s1, s2]);

    assert.equal(report.scenarios.length, 2);
    assert.equal(
      report.leaders.cheapestInfrastructure.winnerTitles.includes("College ERP"),
      true
    );
    assert.ok(report.leaders.bestCostEfficiency.winnerIds.length >= 1);
    assert.ok(report.leaders.lowestSlaBreaches.winnerIds.length >= 1);
    assert.ok(report.leaders.highestScalingSavings.winnerIds.length >= 1);
    assert.equal(report.verdict.perScenarioHighlights.length, 2);
  });

  it("handles missing optional metrics without crashing", () => {
    const s1 = makeScenario(ID_1, "Complete", 0);
    const s2 = makeScenario(ID_2, "Partial", 1);
    const broken = {
      ...s2,
      costComparison: {
        ...s2.costComparison,
        options: [],
      },
      scalingSimulation: {
        ...s2.scalingSimulation,
        elasticSummary: {
          ...s2.scalingSimulation.elasticSummary,
          slaBreachHours: undefined as unknown as number,
        },
      },
    } as ScenarioDetail;

    const report = buildComparisonReport([s1, broken]);
    assert.equal(report.scenarios[1].iaasOnDemandMonthly, null);
    assert.equal(report.scenarios[1].slaBreachHours, null);
    assert.ok(report.leaders.lowestSlaBreaches.winnerIds.includes(ID_1));
  });

  it("compares 4 scenarios accurately and preserves selection order", () => {
    const s1 = makeScenario(ID_1, "ERP", 0);
    const s2 = makeScenario(ID_2, "Food", 1);
    const s3 = makeScenario(ID_3, "Ecom", 2);
    const s4 = makeScenario(ID_4, "Portal", 3);
    const report = buildComparisonReport([s1, s2, s3, s4]);

    assert.deepEqual(
      report.scenarios.map((s) => s.title),
      ["ERP", "Food", "Ecom", "Portal"]
    );
    assert.equal(report.verdict.isSplitDecision, true);
  });
});
