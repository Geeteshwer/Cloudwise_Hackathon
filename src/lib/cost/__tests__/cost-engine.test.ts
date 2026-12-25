import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WorkloadInput } from "@/types/workload";
import { calculateMonthlyCosts } from "@/lib/cost/cost-engine";
import {
  calculateRequiredInstances,
  calculateSharedCharges,
} from "@/lib/cost/shared";
import { WORKLOAD_TEMPLATES } from "@/lib/templates/workload-templates";

function makeWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    projectName: "Cost Test Workload",
    users: 100,
    avgRps: 30,
    peakRps: 60,
    storageGb: 100,
    dataTransferGb: 50,
    requiresOsControl: false,
    mustStayOnCampus: false,
    applicationApproach: "custom-app",
    usesPublicCloudResources: true,
    sharedByCommonOrgGroup: false,
    workloadType: "web-app",
    templateId: "custom",
    hourlyTraffic: Array.from({ length: 24 }, () => 30),
    ...overrides,
  };
}

describe("CloudWise Phase 4 — Monthly Cost Calculator", () => {
  it("enforces minimum 1 instance even at 0 req/s", () => {
    assert.equal(calculateRequiredInstances(0, 100), 1);
    assert.equal(calculateRequiredInstances(0, 150), 1);
    assert.equal(calculateRequiredInstances(70, 100), 1);
    assert.equal(calculateRequiredInstances(71, 100), 2);
  });

  it("computes Small, Medium, and Large IaaS VM tiers and selects the cheapest", () => {
    // At 60 req/s: Small=1 (₹2,880), Medium=1 (₹5,760), Large=1 (₹11,520) -> Small wins
    const smallCase = calculateMonthlyCosts(
      makeWorkload({ peakRps: 60, storageGb: 100, dataTransferGb: 50 })
    );
    assert.equal(smallCase.ok, true);
    if (!smallCase.ok) return;
    assert.equal(smallCase.selectedIaasTier.tierId, "small");
    assert.equal(smallCase.selectedIaasTier.instanceCount, 1);
    assert.equal(smallCase.selectedIaasTier.onDemandComputeCost, 2880);

    // At 280 req/s: Small=4 (₹11,520), Medium=2 (₹11,520), Large=1 (₹11,520) -> tie-break picks fewest instances (Large=1)
    const largeTieCase = calculateMonthlyCosts(makeWorkload({ peakRps: 280 }));
    assert.equal(largeTieCase.ok, true);
    if (!largeTieCase.ok) return;
    assert.equal(largeTieCase.selectedIaasTier.tierId, "large");
    assert.equal(largeTieCase.selectedIaasTier.instanceCount, 1);
    assert.equal(largeTieCase.selectedIaasTier.onDemandComputeCost, 11520);

    // Verify Medium tier row explicitly at 280 req/s (2 × ₹8 × 720 = ₹11,520)
    const medRow = largeTieCase.iaasTierMatrix.find((t) => t.tierId === "medium");
    assert.ok(medRow);
    assert.equal(medRow.instanceCount, 2);
    assert.equal(medRow.onDemandComputeCost, 11520);
  });

  it("handles multiple VM requirements accurately (520 req/s E-commerce peak)", () => {
    const result = calculateMonthlyCosts(
      makeWorkload({
        users: 12000,
        peakRps: 520,
        storageGb: 800,
        dataTransferGb: 1200,
      })
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;

    // Small: ceil(520/70) = 8 × 4 × 720 = ₹23,040
    // Medium: ceil(520/140) = 4 × 8 × 720 = ₹23,040
    // Large: ceil(520/280) = 2 × 16 × 720 = ₹23,040 -> tie-break picks Large (2 VMs)
    assert.equal(result.selectedIaasTier.tierId, "large");
    assert.equal(result.selectedIaasTier.instanceCount, 2);
    assert.equal(result.selectedIaasTier.onDemandComputeCost, 23040);

    // Reserved: 23040 × 0.60 = 13824
    const reserved = result.options.find((o) => o.id === "iaas-reserved");
    assert.equal(reserved?.computeCost, 13824);
    assert.equal(reserved?.storageCost, 1600);
    assert.equal(reserved?.dataTransferCost, 6000);
    assert.equal(reserved?.totalMonthlyCost, 21424);

    // PaaS: ceil(520/105) = 5 × 6 × 720 = 21600
    const paas = result.options.find((o) => o.id === "paas");
    assert.equal(paas?.instanceCount, 5);
    assert.equal(paas?.computeCost, 21600);
    assert.equal(paas?.totalMonthlyCost, 29200);

    // On-premise warning because 520 > 400 req/s
    assert.ok(result.warnings.some((w) => w.includes("exceeds a single unit")));
  });

  it("applies exact 40% Reserved IaaS discount to compute only", () => {
    const result = calculateMonthlyCosts(
      makeWorkload({ peakRps: 185, storageGb: 400, dataTransferGb: 250 })
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;

    const od = result.options.find((o) => o.id === "iaas-on-demand");
    const res = result.options.find((o) => o.id === "iaas-reserved");
    assert.ok(od && res);
    // 185 req/s: Small=3 (₹8,640), Medium=2 (₹11,520), Large=1 (₹11,520) -> Small wins!
    assert.equal(od.instanceCount, 3);
    assert.equal(od.computeCost, 8640);
    assert.equal(res.computeCost, 5184); // 8640 × 0.60
    assert.equal(res.storageCost, 800); // 400 × 2
    assert.equal(res.dataTransferCost, 1250); // 250 × 5
    assert.equal(res.totalMonthlyCost, 7234);
  });

  it("calculates PaaS fixed peak-provisioning baseline (150 × 0.70 = 105 eff req/s)", () => {
    const result = calculateMonthlyCosts(
      makeWorkload({ peakRps: 185, storageGb: 0, dataTransferGb: 0 })
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    const paas = result.options.find((o) => o.id === "paas");
    assert.ok(paas);
    assert.equal(paas.instanceCount, 2); // ceil(185 / 105) = 2
    assert.equal(paas.computeCost, 8640); // 2 × 6 × 720
    assert.equal(paas.totalMonthlyCost, 8640);
  });

  it("calculates SaaS user-based pricing plus academic storage & transfer parity", () => {
    const result = calculateMonthlyCosts(
      makeWorkload({ users: 200, storageGb: 50, dataTransferGb: 40 })
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    const saas = result.options.find((o) => o.id === "saas");
    assert.ok(saas);
    assert.equal(saas.computeCost, 30000); // 200 × 150
    assert.equal(saas.storageCost, 100); // 50 × 2
    assert.equal(saas.dataTransferCost, 200); // 40 × 5
    assert.equal(saas.totalMonthlyCost, 30300);
    assert.equal(saas.instanceCount, null);
  });

  it("calculates On-Premise 36-month amortisation + ₹3,000 upkeep accurately", () => {
    const result = calculateMonthlyCosts(
      makeWorkload({ peakRps: 100, storageGb: 100, dataTransferGb: 20 })
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    const onPrem = result.options.find((o) => o.id === "on-premise");
    assert.ok(onPrem);
    // 240000 / 36 + 3000 = 9666.666... -> 9666.67
    assert.equal(onPrem.computeCost, 9666.67);
    assert.equal(onPrem.storageCost, 200);
    assert.equal(onPrem.dataTransferCost, 100);
    assert.equal(onPrem.totalMonthlyCost, 9966.67);
  });

  it("handles zero storage and zero data transfer cleanly", () => {
    const shared = calculateSharedCharges(0, 0);
    assert.equal(shared.storageCost, 0);
    assert.equal(shared.dataTransferCost, 0);
  });

  it("rejects invalid inputs safely (null, negative, NaN, Infinity, zero users)", () => {
    assert.equal(calculateMonthlyCosts(null as unknown as WorkloadInput).ok, false);
    assert.equal(
      calculateMonthlyCosts(makeWorkload({ users: 0 })).ok,
      false
    );
    assert.equal(
      calculateMonthlyCosts(makeWorkload({ storageGb: -5 })).ok,
      false
    );
    assert.equal(
      calculateMonthlyCosts(makeWorkload({ dataTransferGb: Number.NaN })).ok,
      false
    );
    assert.equal(
      calculateMonthlyCosts(makeWorkload({ peakRps: Number.POSITIVE_INFINITY })).ok,
      false
    );
  });

  it("handles very high workloads without NaN or Infinity", () => {
    const result = calculateMonthlyCosts(
      makeWorkload({
        users: 500000,
        peakRps: 100000,
        storageGb: 50000,
        dataTransferGb: 250000,
      })
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    for (const option of result.options) {
      assert.equal(Number.isFinite(option.totalMonthlyCost), true);
      assert.ok(option.totalMonthlyCost > 0);
    }
  });

  it("calculates valid results for all 5 predefined Phase 2/3 templates", () => {
    for (const tpl of WORKLOAD_TEMPLATES) {
      const result = calculateMonthlyCosts(tpl.sample);
      assert.equal(result.ok, true, `Template ${tpl.id} failed cost calc`);
    }
  });
});
