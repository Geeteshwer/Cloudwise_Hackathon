import type { IaaSTier } from "@/config/rate-card";
import type { RecommendationSuccess } from "@/types/recommendation";
import type { WorkloadInput } from "@/types/workload";

/**
 * TypeScript contracts for the CloudWise Phase 4 Monthly Cost Calculator.
 *
 * Every cost breakdown strictly separates compute, storage, and outbound
 * data transfer so users and evaluators can audit every rupee.
 */

export type CostOptionId =
  | "iaas-on-demand"
  | "iaas-reserved"
  | "paas"
  | "saas"
  | "on-premise";

export interface SharedCharges {
  readonly storageGb: number;
  readonly storageRatePerGbInr: number;
  readonly storageCost: number;
  readonly dataTransferGb: number;
  readonly dataTransferRatePerGbInr: number;
  readonly dataTransferCost: number;
}

export interface IaasTierComparison {
  readonly tierId: IaaSTier["id"];
  readonly tierName: string;
  readonly hourlyRateInr: number;
  readonly capacityRps: number;
  readonly effectiveCapacityRps: number;
  readonly instanceCount: number;
  readonly onDemandComputeCost: number;
  readonly reservedComputeCost: number;
  readonly storageCost: number;
  readonly dataTransferCost: number;
  readonly onDemandTotalCost: number;
  readonly reservedTotalCost: number;
  readonly isSelected: boolean;
}

export interface CostOptionBreakdown {
  readonly id: CostOptionId;
  readonly label: string;
  readonly shortLabel: string;
  readonly category: "IaaS" | "PaaS" | "SaaS" | "On-Premise";
  readonly computeCost: number;
  readonly storageCost: number;
  readonly dataTransferCost: number;
  readonly totalMonthlyCost: number;
  readonly instanceCount: number | null;
  readonly unitCapacityRps: number | null;
  readonly selectedTierName: string | null;
  readonly formulaSummary: string;
  readonly assumptions: readonly string[];
}

export interface CostComparisonSuccess {
  readonly ok: true;
  readonly options: readonly CostOptionBreakdown[];
  readonly iaasTierMatrix: readonly IaasTierComparison[];
  readonly selectedIaasTier: IaasTierComparison;
  readonly sharedCharges: SharedCharges;
  readonly cheapestOption: CostOptionBreakdown;
  readonly mostExpensiveOption: CostOptionBreakdown;
  readonly savingsVsMostExpensive: {
    readonly amountInr: number;
    readonly percentage: number;
  };
  readonly systemParametersUsed: {
    readonly monthlyHours: number;
    readonly billingDaysPerMonth: number;
    readonly targetUtilisation: number;
    readonly minInstances: number;
  };
  readonly warnings: readonly string[];
  readonly academicNotes: readonly string[];
}

export interface CostComparisonFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type CostComparisonResult =
  | CostComparisonSuccess
  | CostComparisonFailure;

export interface EstimateApiSuccess {
  readonly ok: true;
  readonly workload: WorkloadInput;
  readonly recommendation: RecommendationSuccess;
  readonly costComparison: CostComparisonSuccess;
  readonly generatedAt: string;
}

export interface EstimateApiError {
  readonly ok: false;
  readonly error: string;
  readonly details?: readonly string[];
}
