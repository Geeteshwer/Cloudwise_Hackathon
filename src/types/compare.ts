import type { ScenarioDetail } from "@/types/scenario";

export const MIN_COMPARE_SCENARIOS = 2;
export const MAX_COMPARE_SCENARIOS = 4;

/**
 * Safe, normalized snapshot extracted from an existing saved ScenarioDetail.
 * Nullable fields protect the comparison UI and PDF exporter if an older
 * record is missing an optional metric.
 */
export interface ScenarioComparisonSummary {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly createdAt: string;
  readonly projectName: string;
  readonly workloadType: string;
  readonly users: number | null;
  readonly avgRps: number | null;
  readonly peakRps: number | null;
  readonly storageGb: number | null;
  readonly dataTransferGb: number | null;
  readonly serviceModel: string | null;
  readonly serviceRuleId: string | null;
  readonly deploymentModel: string | null;
  readonly deploymentRuleId: string | null;
  readonly applicationApproach: string | null;
  readonly warningCount: number;
  readonly warningSummaries: readonly string[];
  readonly iaasOnDemandMonthly: number | null;
  readonly iaasReservedMonthly: number | null;
  readonly paasMonthly: number | null;
  readonly saasMonthly: number | null;
  readonly onPremiseMonthly: number | null;
  readonly cheapestOptionLabel: string | null;
  readonly cheapestOptionMonthly: number | null;
  readonly savingsVsMostExpensiveInr: number | null;
  readonly savingsVsMostExpensivePct: number | null;
  /** Cheapest monthly total divided by users (INR/user/month) */
  readonly costPerUserInr: number | null;
  readonly computeProfileName: string | null;
  readonly fixedComputeMonthly: number | null;
  readonly elasticComputeMonthly: number | null;
  readonly scalingSavingsMonthly: number | null;
  readonly scalingSavingsPct: number | null;
  readonly slaBreachHours: number | null;
  readonly unmetCapacityRps: number | null;
  readonly elasticUtilisationPct: number | null;
  readonly elasticWastePct: number | null;
}

export interface ComparisonLeader {
  readonly metricKey:
    | "cheapestInfrastructure"
    | "bestCostEfficiency"
    | "lowestSlaBreaches"
    | "highestScalingSavings";
  readonly label: string;
  readonly winnerIds: readonly string[];
  readonly winnerTitles: readonly string[];
  readonly value: number | null;
  readonly unit: string;
  readonly detail: string;
}

export interface ComparisonVerdict {
  readonly isSplitDecision: boolean;
  readonly headline: string;
  readonly explanation: string;
  readonly perScenarioHighlights: readonly {
    readonly scenarioId: string;
    readonly title: string;
    readonly cheapestOption: string;
    readonly efficiencyNote: string;
    readonly slaNote: string;
    readonly scalingNote: string;
  }[];
}

export interface ScenarioComparisonReport {
  readonly scenarios: readonly ScenarioComparisonSummary[];
  readonly leaders: {
    readonly cheapestInfrastructure: ComparisonLeader;
    readonly bestCostEfficiency: ComparisonLeader;
    readonly lowestSlaBreaches: ComparisonLeader;
    readonly highestScalingSavings: ComparisonLeader;
  };
  readonly lowestRowValues: {
    readonly iaasOnDemandMonthly: number | null;
    readonly iaasReservedMonthly: number | null;
    readonly paasMonthly: number | null;
    readonly saasMonthly: number | null;
    readonly onPremiseMonthly: number | null;
    readonly cheapestOptionMonthly: number | null;
    readonly elasticComputeMonthly: number | null;
    readonly fixedComputeMonthly: number | null;
    readonly slaBreachHours: number | null;
    readonly unmetCapacityRps: number | null;
    readonly costPerUserInr: number | null;
  };
  readonly verdict: ComparisonVerdict;
  readonly generatedAt: string;
}

export interface CompareSelectionValidation {
  readonly valid: boolean;
  readonly ids: string[];
  readonly errors: string[];
}

export interface CompareApiSuccess {
  readonly success: true;
  readonly scenarios: readonly ScenarioDetail[];
  readonly report: ScenarioComparisonReport;
}

export interface CompareApiError {
  readonly success: false;
  readonly error: string;
  readonly details?: readonly string[];
  readonly missingIds?: readonly string[];
}
