import type { CostComparisonSuccess } from "@/types/cost";
import type { RecommendationSuccess } from "@/types/recommendation";
import type {
  ScalingComputeProfileId,
  ScalingSimulationSuccess,
} from "@/types/scaling";
import type { WorkloadInput, WorkloadType } from "@/types/workload";

export interface SaveScenarioRequest {
  readonly title?: string;
  readonly description?: string;
  readonly workload: WorkloadInput;
  readonly computeProfileId?: ScalingComputeProfileId;
}

export interface SaveScenarioResponse {
  readonly success: true;
  readonly scenarioId: string;
  readonly scenarioUrl: string;
  readonly createdAt: string;
}

export interface ScenarioListItem {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly workloadId: string;
  readonly projectName: string;
  readonly workloadType: WorkloadType;
  readonly users: number;
  readonly peakRps: number;
  readonly serviceModel: string;
  readonly deploymentModel: string;
  readonly cheapestOptionLabel: string;
  readonly cheapestMonthlyCostInr: number;
  readonly elasticMonthlyComputeCostInr: number;
  readonly slaBreachHours: number;
  readonly computeProfileId: ScalingComputeProfileId;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ScenarioDetail {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly workloadId: string;
  readonly workload: WorkloadInput;
  readonly recommendation: RecommendationSuccess;
  readonly costComparison: CostComparisonSuccess;
  readonly scalingSimulation: ScalingSimulationSuccess;
  readonly computeProfileId: ScalingComputeProfileId;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ScenarioListResponse {
  readonly success: true;
  readonly scenarios: readonly ScenarioListItem[];
  readonly total: number;
  readonly limit: number;
  readonly offset: number;
}

export interface ScenarioApiError {
  readonly success: false;
  readonly error: string;
  readonly details?: readonly string[];
}
