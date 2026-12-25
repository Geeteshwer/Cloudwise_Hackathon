import type { SharedCharges } from "@/types/cost";
import type { WorkloadInput } from "@/types/workload";

/**
 * TypeScript contracts for the CloudWise Phase 5 Elastic Scaling Simulator.
 */

export type ScalingComputeProfileId =
  | "iaas-small"
  | "iaas-medium"
  | "iaas-large"
  | "paas";

export interface ScalingComputeProfile {
  readonly id: ScalingComputeProfileId;
  readonly name: string;
  readonly shortName: string;
  readonly category: "IaaS" | "PaaS";
  readonly hourlyRateInr: number;
  readonly rawCapacityRps: number;
  readonly effectiveCapacityRps: number;
}

export type ScalingAction =
  | "initial"
  | "steady"
  | "scale-up-requested"
  | "scale-up-arrived"
  | "scale-down";

export interface HourlyScalingRow {
  readonly hour: number;
  readonly hourLabel: string;
  readonly demandRps: number;
  readonly requiredInstances: number;
  readonly elasticInstances: number;
  readonly elasticAvailableCapacityRps: number;
  readonly elasticRawCapacityRps: number;
  readonly elasticUtilisationPct: number;
  readonly elasticWastePct: number;
  readonly elasticHourlyCostInr: number;
  readonly fixedInstances: number;
  readonly fixedAvailableCapacityRps: number;
  readonly fixedUtilisationPct: number;
  readonly fixedWastePct: number;
  readonly fixedHourlyCostInr: number;
  readonly isSlaBreach: boolean;
  readonly unmetCapacityRps: number;
  readonly action: ScalingAction;
  readonly actionNote: string;
  readonly pendingScaleUpTarget: number | null;
}

export interface StrategySummary {
  readonly strategy: "fixed" | "elastic";
  readonly label: string;
  readonly dailyInstanceHours: number;
  readonly monthlyInstanceHours: number;
  /** Peak or max simultaneous instances running during the 24-hour cycle */
  readonly peakRunningInstances: number;
  /** Minimum simultaneous instances running during the 24-hour cycle */
  readonly minRunningInstances: number;
  readonly monthlyComputeCostInr: number;
  readonly storageCostInr: number;
  readonly dataTransferCostInr: number;
  readonly totalInfrastructureCostInr: number;
  readonly averageUtilisationPct: number;
  readonly wastedCapacityPct: number;
  readonly slaBreachHours: number;
  /** Sum of hourly unmet req/s capacity across all 24 hours */
  readonly totalUnmetCapacityRps: number;
}

export interface ScalingSimulationSuccess {
  readonly ok: true;
  readonly projectName: string;
  readonly computeProfile: ScalingComputeProfile;
  readonly parametersUsed: {
    readonly billingDaysPerMonth: number;
    readonly monthlyHours: number;
    readonly targetUtilisation: number;
    readonly minInstances: number;
    readonly scaleUpDelayHours: number;
  };
  readonly sharedCharges: SharedCharges;
  readonly hourlyRows: readonly HourlyScalingRow[];
  readonly slaBreachHoursList: readonly number[];
  readonly fixedSummary: StrategySummary;
  readonly elasticSummary: StrategySummary;
  readonly savings: {
    readonly monthlyComputeSavingsInr: number;
    readonly computeSavingsPct: number;
    readonly monthlyTotalInfraSavingsInr: number;
    readonly totalInfraSavingsPct: number;
  };
  readonly assumptions: readonly string[];
}

export interface ScalingSimulationFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type ScalingSimulationResult =
  | ScalingSimulationSuccess
  | ScalingSimulationFailure;

export interface ScalingApiSuccess {
  readonly ok: true;
  readonly workload: WorkloadInput;
  readonly simulation: ScalingSimulationSuccess;
  readonly generatedAt: string;
}

export interface ScalingApiError {
  readonly ok: false;
  readonly error: string;
  readonly details?: readonly string[];
}
