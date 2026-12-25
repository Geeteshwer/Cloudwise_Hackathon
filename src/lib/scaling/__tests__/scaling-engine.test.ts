import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runScalingSimulation } from "@/lib/scaling/scaling-engine";
import { WORKLOAD_TEMPLATES } from "@/lib/templates/workload-templates";

describe("CloudWise Phase 5 — Elastic Scaling Simulator", () => {
  it("handles stable traffic throughout the day with zero SLA breaches and zero savings", () => {
    const traffic = Array.from({ length: 24 }, () => 50);
    const result = runScalingSimulation({
      projectName: "Stable API",
      hourlyTraffic: traffic,
      storageGb: 100,
      dataTransferGb: 50,
      profileId: "iaas-small",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.fixedSummary.monthlyInstanceHours, 720);
    assert.equal(result.elasticSummary.monthlyInstanceHours, 720);
    assert.equal(result.fixedSummary.monthlyComputeCostInr, 2880); // 1 × ₹4 × 720
    assert.equal(result.elasticSummary.monthlyComputeCostInr, 2880);
    assert.equal(result.savings.monthlyComputeSavingsInr, 0);
    assert.equal(result.elasticSummary.slaBreachHours, 0);
    assert.equal(result.elasticSummary.totalUnmetCapacityRps, 0);
  });

  it("applies a strict 1-hour scale-up delay during a sudden traffic spike", () => {
    // IaaS Small: 70 eff req/s per instance.
    // Hour 0-1: 50 req/s (1 instance).
    // Hour 2: 200 req/s (needs 3) -> ONLY 1 running! SLA breach! Queues 3 for Hour 3.
    // Hour 3: 200 req/s -> 3 instances arrive! OK!
    // Hour 4+: 50 req/s -> scales back down to 1!
    const traffic = Array.from({ length: 24 }, (_, h) =>
      h === 2 || h === 3 ? 200 : 50
    );

    const result = runScalingSimulation({
      projectName: "Spike App",
      hourlyTraffic: traffic,
      storageGb: 0,
      dataTransferGb: 0,
      profileId: "iaas-small",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    const h1 = result.hourlyRows[1];
    const h2 = result.hourlyRows[2];
    const h3 = result.hourlyRows[3];
    const h4 = result.hourlyRows[4];

    assert.equal(h1.elasticInstances, 1);
    assert.equal(h2.requiredInstances, 3);
    assert.equal(h2.elasticInstances, 1); // Delayed by 1 hour!
    assert.equal(h2.isSlaBreach, true);
    assert.equal(h2.unmetCapacityRps, 130); // 200 - 70
    assert.equal(h2.action, "scale-up-requested");

    assert.equal(h3.elasticInstances, 3); // Arrived after 1 hour!
    assert.equal(h3.isSlaBreach, false);
    assert.equal(h3.action, "scale-up-arrived");

    assert.equal(h4.elasticInstances, 1); // Scaled down safely
    assert.equal(h4.action, "scale-down");

    assert.deepEqual(result.slaBreachHoursList, [2]);
    assert.ok(result.savings.monthlyComputeSavingsInr > 0);
  });

  it("scales down safely when traffic gradually decreases while keeping at least 1 instance", () => {
    const traffic = [
      300, 220, 140, 70, 30, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ];
    const result = runScalingSimulation({
      projectName: "Cooldown Workload",
      hourlyTraffic: traffic,
      storageGb: 50,
      dataTransferGb: 20,
      profileId: "iaas-small",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    // 300/70 -> 5, 220/70 -> 4, 140/70 -> 2, 70/70 -> 1, 0 -> 1 (min 1!)
    assert.equal(result.hourlyRows[0].elasticInstances, 5);
    assert.equal(result.hourlyRows[1].elasticInstances, 4);
    assert.equal(result.hourlyRows[2].elasticInstances, 2);
    assert.equal(result.hourlyRows[3].elasticInstances, 1);
    for (let h = 4; h < 24; h += 1) {
      assert.equal(result.hourlyRows[h].elasticInstances, 1);
    }
    assert.equal(result.elasticSummary.slaBreachHours, 0);
    assert.ok(result.elasticSummary.monthlyComputeCostInr < result.fixedSummary.monthlyComputeCostInr);
  });

  it("handles peak demand exceeding single-instance capacity across all profiles", () => {
    const traffic = Array.from({ length: 24 }, (_, h) =>
      h >= 10 && h <= 14 ? 500 : 100
    );
    const result = runScalingSimulation({
      projectName: "High Peak App",
      hourlyTraffic: traffic,
      storageGb: 200,
      dataTransferGb: 100,
      profileId: "paas", // 150 raw * 0.70 = 105 eff req/s, ₹6/hr
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    // 500 / 105 = 4.76 -> 5 instances fixed
    assert.equal(result.fixedSummary.peakRunningInstances, 5);
    assert.equal(result.fixedSummary.monthlyComputeCostInr, 5 * 6 * 720);
    // Hour 10 spikes from 1 -> 5 (4h lag breach at hour 10 only)
    assert.equal(result.hourlyRows[10].elasticInstances, 1);
    assert.equal(result.hourlyRows[10].isSlaBreach, true);
    assert.equal(result.hourlyRows[11].elasticInstances, 5);
    assert.equal(result.hourlyRows[11].isSlaBreach, false);
  });

  it("enforces minimum 1 instance even when all 24 hours are 0 req/s", () => {
    const result = runScalingSimulation({
      projectName: "Idle App",
      hourlyTraffic: Array.from({ length: 24 }, () => 0),
      storageGb: 0,
      dataTransferGb: 0,
      profileId: "iaas-small",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.elasticSummary.minRunningInstances, 1);
    assert.equal(result.fixedSummary.minRunningInstances, 1);
    assert.equal(result.elasticSummary.monthlyComputeCostInr, 2880);
    assert.equal(result.elasticSummary.averageUtilisationPct, 0);
    assert.equal(result.elasticSummary.wastedCapacityPct, 100);
  });

  it("never uses future traffic information when making scaling decisions (causal guarantee)", () => {
    const baseTraffic = Array.from({ length: 24 }, () => 50);
    const futureSpikeTraffic = [...baseTraffic];
    futureSpikeTraffic[15] = 500;
    futureSpikeTraffic[16] = 500;

    const a = runScalingSimulation({
      projectName: "Base",
      hourlyTraffic: baseTraffic,
      storageGb: 10,
      dataTransferGb: 10,
      profileId: "iaas-small",
    });
    const b = runScalingSimulation({
      projectName: "Future Spike",
      hourlyTraffic: futureSpikeTraffic,
      storageGb: 10,
      dataTransferGb: 10,
      profileId: "iaas-small",
    });

    assert.equal(a.ok && b.ok, true);
    if (!a.ok || !b.ok) return;

    // Every elastic decision in hours 0..14 must be 100% identical despite spike at hour 15
    for (let h = 0; h < 15; h += 1) {
      assert.equal(
        a.hourlyRows[h].elasticInstances,
        b.hourlyRows[h].elasticInstances,
        `Hour ${h} elastic instances depended on future spike!`
      );
      assert.equal(a.hourlyRows[h].action, b.hourlyRows[h].action);
    }
  });

  it("keeps monthly costs consistent over 30 days (720 hours) and separates compute from storage/egress", () => {
    const traffic = Array.from({ length: 24 }, (_, h) => (h < 12 ? 50 : 140));
    const result = runScalingSimulation({
      projectName: "Day Night Split",
      hourlyTraffic: traffic,
      storageGb: 100, // ₹200
      dataTransferGb: 40, // ₹200
      profileId: "iaas-small", // ₹4/hr, 70 eff req/s
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    // Daily elastic instances: 12 hrs @ 1, hour 12 @ 1 (delayed), 11 hrs @ 2 = 12 + 1 + 22 = 35 inst-hrs/day
    assert.equal(result.elasticSummary.dailyInstanceHours, 35);
    assert.equal(result.elasticSummary.monthlyInstanceHours, 35 * 30);
    assert.equal(result.elasticSummary.monthlyComputeCostInr, 35 * 30 * 4);
    assert.equal(
      result.elasticSummary.totalInfrastructureCostInr,
      35 * 30 * 4 + 200 + 200
    );

    // Fixed: 2 inst × 720 hrs × ₹4 = 5760
    assert.equal(result.fixedSummary.monthlyInstanceHours, 1440);
    assert.equal(result.fixedSummary.monthlyComputeCostInr, 5760);
    assert.equal(result.fixedSummary.totalInfrastructureCostInr, 5760 + 200 + 200);
    assert.equal(result.savings.monthlyComputeSavingsInr, 5760 - 4200);
  });

  it("rejects invalid inputs safely", () => {
    assert.equal(
      runScalingSimulation({
        projectName: "Bad length",
        hourlyTraffic: [10, 20],
        storageGb: 0,
        dataTransferGb: 0,
      }).ok,
      false
    );
    assert.equal(
      runScalingSimulation({
        projectName: "Negative",
        hourlyTraffic: Array.from({ length: 24 }, (_, i) => (i === 5 ? -1 : 10)),
        storageGb: 0,
        dataTransferGb: 0,
      }).ok,
      false
    );
    assert.equal(
      runScalingSimulation({
        projectName: "NaN",
        hourlyTraffic: Array.from({ length: 24 }, (_, i) =>
          i === 3 ? Number.NaN : 10
        ),
        storageGb: 0,
        dataTransferGb: 0,
      }).ok,
      false
    );
    assert.equal(
      runScalingSimulation({
        projectName: "Bad profile",
        hourlyTraffic: Array.from({ length: 24 }, () => 10),
        storageGb: 0,
        dataTransferGb: 0,
        profileId: "unknown-tier" as "iaas-small",
      }).ok,
      false
    );
  });

  it("runs cleanly on all 5 Phase 2 templates with no NaN, negatives, or zero instances", () => {
    for (const tpl of WORKLOAD_TEMPLATES) {
      const result = runScalingSimulation({
        projectName: tpl.name,
        hourlyTraffic: tpl.sample.hourlyTraffic,
        storageGb: tpl.sample.storageGb,
        dataTransferGb: tpl.sample.dataTransferGb,
      });
      assert.equal(result.ok, true, `Template ${tpl.id} failed`);
      if (!result.ok) continue;

      assert.ok(Number.isFinite(result.elasticSummary.monthlyComputeCostInr));
      assert.ok(result.elasticSummary.monthlyComputeCostInr >= 0);
      assert.ok(result.fixedSummary.monthlyComputeCostInr >= 0);
      assert.ok(result.elasticSummary.minRunningInstances >= 1);
      assert.ok(result.fixedSummary.minRunningInstances >= 1);
      for (const row of result.hourlyRows) {
        assert.ok(row.elasticInstances >= 1);
        assert.ok(row.fixedInstances >= 1);
        assert.ok(Number.isFinite(row.elasticUtilisationPct));
        assert.ok(Number.isFinite(row.elasticWastePct));
      }
    }
  });
});
