import { formatInr } from "@/config/rate-card";
import { isValidUuid } from "@/lib/scenarios/validation";
import type { CostOptionId } from "@/types/cost";
import type {
  CompareSelectionValidation,
  ComparisonLeader,
  ComparisonVerdict,
  ScenarioComparisonReport,
  ScenarioComparisonSummary,
} from "@/types/compare";
import type { ScenarioDetail } from "@/types/scenario";
import {
  MAX_COMPARE_SCENARIOS,
  MIN_COMPARE_SCENARIOS,
} from "@/types/compare";

/**
 * Validates that a list of scenario IDs contains 2 to 4 unique, well-formed UUIDs.
 */
export function validateComparisonSelection(
  rawIds: unknown
): CompareSelectionValidation {
  if (!Array.isArray(rawIds)) {
    return {
      valid: false,
      ids: [],
      errors: ["Scenario selection must be a list of scenario UUIDs."],
    };
  }

  const trimmed = rawIds
    .map((id) => (typeof id === "string" ? id.trim() : ""))
    .filter((id) => id.length > 0);

  const errors: string[] = [];
  if (trimmed.length < MIN_COMPARE_SCENARIOS) {
    errors.push(
      `Select at least ${MIN_COMPARE_SCENARIOS} scenarios to compare.`
    );
  }
  if (trimmed.length > MAX_COMPARE_SCENARIOS) {
    errors.push(
      `You can compare up to ${MAX_COMPARE_SCENARIOS} scenarios at a time.`
    );
  }

  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of trimmed) {
    if (!isValidUuid(id)) {
      errors.push(`Invalid scenario ID format: "${id}".`);
      continue;
    }
    const lower = id.toLowerCase();
    if (seen.has(lower)) {
      duplicates.add(id);
    } else {
      seen.add(lower);
    }
  }

  if (duplicates.size > 0) {
    errors.push(
      `Duplicate scenario selection is not allowed (${Array.from(duplicates).join(", ")}).`
    );
  }

  return {
    valid: errors.length === 0,
    ids: trimmed,
    errors,
  };
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function extractOptionMonthlyCost(
  scenario: ScenarioDetail,
  optionId: CostOptionId
): number | null {
  const options = scenario.costComparison?.options;
  if (!Array.isArray(options)) return null;
  const found = options.find((opt) => opt.id === optionId);
  return found ? asFiniteNumber(found.totalMonthlyCost) : null;
}

/**
 * Projects a persisted ScenarioDetail into a null-safe comparison summary
 * WITHOUT recalculating any Phase 3, 4, or 5 values.
 */
export function normalizeScenarioForCompare(
  scenario: ScenarioDetail
): ScenarioComparisonSummary {
  const rec = scenario.recommendation;
  const cost = scenario.costComparison;
  const scaling = scenario.scalingSimulation;
  const w = scenario.workload;

  const warningSummaries: string[] = [];
  if (Array.isArray(rec?.serviceModel?.conflicts)) {
    for (const c of rec.serviceModel.conflicts) {
      if (c?.title) warningSummaries.push(c.title);
    }
  }
  if (Array.isArray(rec?.deploymentModel?.conflicts)) {
    for (const c of rec.deploymentModel.conflicts) {
      if (c?.title) warningSummaries.push(c.title);
    }
  }
  if (Array.isArray(rec?.crossModelNotes)) {
    for (const c of rec.crossModelNotes) {
      if (c?.title) warningSummaries.push(c.title);
    }
  }
  if (Array.isArray(cost?.warnings)) {
    for (const msg of cost.warnings) {
      if (typeof msg === "string" && msg.trim()) {
        warningSummaries.push(msg);
      }
    }
  }

  const users = asFiniteNumber(w?.users);
  const cheapestOptionMonthly = asFiniteNumber(
    cost?.cheapestOption?.totalMonthlyCost
  );
  const costPerUserInr =
    users !== null && users > 0 && cheapestOptionMonthly !== null
      ? Math.round((cheapestOptionMonthly / users + Number.EPSILON) * 100) / 100
      : null;

  return {
    id: scenario.id,
    title: scenario.title || w?.projectName || "Untitled Scenario",
    description: scenario.description ?? null,
    createdAt: scenario.createdAt,
    projectName: w?.projectName ?? "Unknown",
    workloadType: w?.workloadType ?? "Unknown",
    users,
    avgRps: asFiniteNumber(w?.avgRps),
    peakRps: asFiniteNumber(w?.peakRps),
    storageGb: asFiniteNumber(w?.storageGb),
    dataTransferGb: asFiniteNumber(w?.dataTransferGb),
    serviceModel: rec?.serviceModel?.model ?? null,
    serviceRuleId: rec?.serviceModel?.matchedRuleId ?? null,
    deploymentModel: rec?.deploymentModel?.model ?? null,
    deploymentRuleId: rec?.deploymentModel?.matchedRuleId ?? null,
    applicationApproach: w?.applicationApproach ?? null,
    warningCount: warningSummaries.length,
    warningSummaries,
    iaasOnDemandMonthly: extractOptionMonthlyCost(scenario, "iaas-on-demand"),
    iaasReservedMonthly: extractOptionMonthlyCost(scenario, "iaas-reserved"),
    paasMonthly: extractOptionMonthlyCost(scenario, "paas"),
    saasMonthly: extractOptionMonthlyCost(scenario, "saas"),
    onPremiseMonthly: extractOptionMonthlyCost(scenario, "on-premise"),
    cheapestOptionLabel: cost?.cheapestOption?.shortLabel ?? null,
    cheapestOptionMonthly,
    savingsVsMostExpensiveInr: asFiniteNumber(
      cost?.savingsVsMostExpensive?.amountInr
    ),
    savingsVsMostExpensivePct: asFiniteNumber(
      cost?.savingsVsMostExpensive?.percentage
    ),
    costPerUserInr,
    computeProfileName: scaling?.computeProfile?.name ?? null,
    fixedComputeMonthly: asFiniteNumber(
      scaling?.fixedSummary?.monthlyComputeCostInr
    ),
    elasticComputeMonthly: asFiniteNumber(
      scaling?.elasticSummary?.monthlyComputeCostInr
    ),
    scalingSavingsMonthly: asFiniteNumber(
      scaling?.savings?.monthlyComputeSavingsInr
    ),
    scalingSavingsPct: asFiniteNumber(scaling?.savings?.computeSavingsPct),
    slaBreachHours: asFiniteNumber(scaling?.elasticSummary?.slaBreachHours),
    unmetCapacityRps: asFiniteNumber(
      scaling?.elasticSummary?.totalUnmetCapacityRps
    ),
    elasticUtilisationPct: asFiniteNumber(
      scaling?.elasticSummary?.averageUtilisationPct
    ),
    elasticWastePct: asFiniteNumber(scaling?.elasticSummary?.wastedCapacityPct),
  };
}

function findMin(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  return valid.length > 0 ? Math.min(...valid) : null;
}

function buildLeader(
  scenarios: readonly ScenarioComparisonSummary[],
  metricKey: ComparisonLeader["metricKey"],
  label: string,
  selector: (s: ScenarioComparisonSummary) => number | null,
  mode: "min" | "max",
  unit: string,
  formatDetail: (value: number, titles: string[]) => string
): ComparisonLeader {
  const pairs = scenarios
    .map((s) => ({ s, val: selector(s) }))
    .filter((p): p is { s: ScenarioComparisonSummary; val: number } =>
      p.val !== null && Number.isFinite(p.val)
    );

  if (pairs.length === 0) {
    return {
      metricKey,
      label,
      winnerIds: [],
      winnerTitles: [],
      value: null,
      unit,
      detail: "Data unavailable for the selected scenarios.",
    };
  }

  const bestValue =
    mode === "min"
      ? Math.min(...pairs.map((p) => p.val))
      : Math.max(...pairs.map((p) => p.val));

  const winners = pairs.filter((p) => Math.abs(p.val - bestValue) < 0.005);
  const winnerIds = winners.map((w) => w.s.id);
  const winnerTitles = winners.map((w) => w.s.title);

  return {
    metricKey,
    label,
    winnerIds,
    winnerTitles,
    value: bestValue,
    unit,
    detail: formatDetail(bestValue, winnerTitles),
  };
}

/**
 * Generates a deterministic, rule-based comparison report and verdict
 * directly from saved Neon PostgreSQL scenario records.
 *
 * Explicitly avoids declaring one universal winner when different scenarios
 * excel at different metrics (split decision).
 */
export function buildComparisonReport(
  details: readonly ScenarioDetail[]
): ScenarioComparisonReport {
  const scenarios = details.map(normalizeScenarioForCompare);

  const cheapestInfrastructure = buildLeader(
    scenarios,
    "cheapestInfrastructure",
    "Lowest Cheapest Monthly Option",
    (s) => s.cheapestOptionMonthly,
    "min",
    "INR/month",
    (val, titles) =>
      `${titles.join(" & ")} achieved the lowest monthly option cost at ${formatInr(val, 2)}/mo.`
  );

  const bestCostEfficiency = buildLeader(
    scenarios,
    "bestCostEfficiency",
    "Best Cost Efficiency (Per User)",
    (s) => s.costPerUserInr,
    "min",
    "INR/user/month",
    (val, titles) =>
      `${titles.join(" & ")} had the lowest monthly cost per user at ${formatInr(val, 2)}/user/mo.`
  );

  const lowestSlaBreaches = buildLeader(
    scenarios,
    "lowestSlaBreaches",
    "Lowest SLA Breach Hours",
    (s) => s.slaBreachHours,
    "min",
    "hours",
    (val, titles) =>
      val === 0
        ? `${titles.join(" & ")} recorded zero SLA breach hours across the 24-hour cycle.`
        : `${titles.join(" & ")} recorded the fewest SLA breaches at ${val} hour(s).`
  );

  const highestScalingSavings = buildLeader(
    scenarios,
    "highestScalingSavings",
    "Highest Elastic Scaling Savings",
    (s) => s.scalingSavingsMonthly,
    "max",
    "INR/month",
    (val, titles) =>
      val > 0
        ? `${titles.join(" & ")} unlocked the highest monthly compute savings at ${formatInr(val, 2)}/mo.`
        : `No positive elastic scaling savings were observed (max ${formatInr(val, 2)}/mo).`
  );

  const lowestRowValues = {
    iaasOnDemandMonthly: findMin(scenarios.map((s) => s.iaasOnDemandMonthly)),
    iaasReservedMonthly: findMin(scenarios.map((s) => s.iaasReservedMonthly)),
    paasMonthly: findMin(scenarios.map((s) => s.paasMonthly)),
    saasMonthly: findMin(scenarios.map((s) => s.saasMonthly)),
    onPremiseMonthly: findMin(scenarios.map((s) => s.onPremiseMonthly)),
    cheapestOptionMonthly: findMin(
      scenarios.map((s) => s.cheapestOptionMonthly)
    ),
    elasticComputeMonthly: findMin(
      scenarios.map((s) => s.elasticComputeMonthly)
    ),
    fixedComputeMonthly: findMin(scenarios.map((s) => s.fixedComputeMonthly)),
    slaBreachHours: findMin(scenarios.map((s) => s.slaBreachHours)),
    unmetCapacityRps: findMin(scenarios.map((s) => s.unmetCapacityRps)),
    costPerUserInr: findMin(scenarios.map((s) => s.costPerUserInr)),
  };

  // Determine whether a single scenario leads every available dimension (unanimous) or split
  const leaderSets = [
    cheapestInfrastructure.winnerIds,
    bestCostEfficiency.winnerIds,
    lowestSlaBreaches.winnerIds,
    highestScalingSavings.winnerIds,
  ].filter((ids) => ids.length > 0);

  const unanimousWinners =
    leaderSets.length > 0
      ? scenarios.filter((s) => leaderSets.every((set) => set.includes(s.id)))
      : [];

  const isSplitDecision = unanimousWinners.length === 0;

  const verdict: ComparisonVerdict = {
    isSplitDecision,
    headline: isSplitDecision
      ? "Trade-off decision: no single scenario wins every metric"
      : unanimousWinners.length === 1
        ? `Clear leader across compared metrics: ${unanimousWinners[0].title}`
        : `Tied across compared metrics: ${unanimousWinners.map((w) => w.title).join(" & ")}`,
    explanation: isSplitDecision
      ? `Different scenarios lead different dimensions — ${cheapestInfrastructure.winnerTitles.join(" & ") || "N/A"} is cheapest overall, ${bestCostEfficiency.winnerTitles.join(" & ") || "N/A"} is lowest cost per user, ${lowestSlaBreaches.winnerTitles.join(" & ") || "N/A"} has the fewest SLA breaches, and ${highestScalingSavings.winnerTitles.join(" & ") || "N/A"} gains the most from elastic scaling. Choose based on whether budget, per-user efficiency, or SLA reliability is your priority.`
      : `${unanimousWinners.map((w) => w.title).join(" & ")} achieved the strongest (or tied) result on total monthly cost, per-user efficiency, SLA breaches, and elastic scaling savings.`,
    perScenarioHighlights: scenarios.map((s) => ({
      scenarioId: s.id,
      title: s.title,
      cheapestOption:
        s.cheapestOptionLabel && s.cheapestOptionMonthly !== null
          ? `${s.cheapestOptionLabel} (${formatInr(s.cheapestOptionMonthly, 2)}/mo)`
          : "Unavailable",
      efficiencyNote:
        s.costPerUserInr !== null
          ? `${formatInr(s.costPerUserInr, 2)}/user/mo`
          : "Unavailable",
      slaNote:
        s.slaBreachHours !== null
          ? `${s.slaBreachHours} breach hr(s)`
          : "Unavailable",
      scalingNote:
        s.scalingSavingsMonthly !== null
          ? `${formatInr(s.scalingSavingsMonthly, 2)}/mo saved (${s.scalingSavingsPct ?? 0}%)`
          : "Unavailable",
    })),
  };

  return {
    scenarios,
    leaders: {
      cheapestInfrastructure,
      bestCostEfficiency,
      lowestSlaBreaches,
      highestScalingSavings,
    },
    lowestRowValues,
    verdict,
    generatedAt: new Date().toISOString(),
  };
}
