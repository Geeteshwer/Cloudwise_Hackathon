/**
 * TypeScript contracts for the CloudWise Phase 3 Recommendation Engine.
 *
 * Kept separate from React components so both UI pages and backend API routes
 * (in Phase 4) can share the exact same structured recommendation payload.
 */

export type ServiceModelId = "IaaS" | "PaaS" | "SaaS";

export type DeploymentModelId =
  | "Public Cloud"
  | "Private Cloud"
  | "Hybrid Cloud"
  | "Community Cloud";

export interface RecommendationConflict {
  readonly id: string;
  readonly severity: "info" | "warning";
  readonly title: string;
  readonly detail: string;
  readonly resolution: string;
}

export interface AlternativeEvaluation<TId extends string> {
  readonly model: TId;
  readonly name: string;
  readonly reasonNotSelected: string;
}

export interface ServiceModelMetadata {
  readonly id: ServiceModelId;
  readonly fullName: string;
  readonly tagline: string;
  readonly userManages: string;
  readonly providerManages: string;
  readonly abesRateCardLink: string;
  readonly advantages: readonly string[];
  readonly tradeoffs: readonly string[];
  readonly bestFor: readonly string[];
}

export interface DeploymentModelMetadata {
  readonly id: DeploymentModelId;
  readonly tagline: string;
  readonly ownership: string;
  readonly isolation: string;
  readonly advantages: readonly string[];
  readonly tradeoffs: readonly string[];
  readonly bestFor: readonly string[];
}

export interface DecisionRuleDoc {
  readonly id: string;
  readonly priority: number;
  readonly targetModel: ServiceModelId | DeploymentModelId;
  readonly conditionSummary: string;
  readonly rationale: string;
}

export interface ServiceModelRecommendation {
  readonly model: ServiceModelId;
  readonly fullName: string;
  readonly matchedRuleId: string;
  readonly matchedRuleTitle: string;
  readonly explanation: string;
  readonly assumptions: readonly string[];
  readonly advantages: readonly string[];
  readonly tradeoffs: readonly string[];
  readonly alternatives: readonly AlternativeEvaluation<ServiceModelId>[];
  readonly conflicts: readonly RecommendationConflict[];
}

export interface DeploymentModelRecommendation {
  readonly model: DeploymentModelId;
  readonly matchedRuleId: string;
  readonly matchedRuleTitle: string;
  readonly explanation: string;
  readonly assumptions: readonly string[];
  readonly advantages: readonly string[];
  readonly tradeoffs: readonly string[];
  readonly alternatives: readonly AlternativeEvaluation<DeploymentModelId>[];
  readonly conflicts: readonly RecommendationConflict[];
}

export interface RecommendationSuccess {
  readonly ok: true;
  readonly serviceModel: ServiceModelRecommendation;
  readonly deploymentModel: DeploymentModelRecommendation;
  readonly crossModelNotes: readonly RecommendationConflict[];
  readonly evaluatedAtContext: {
    readonly projectName: string;
    readonly users: number;
    readonly avgRps: number;
    readonly peakRps: number;
    readonly storageGb: number;
    readonly dataTransferGb: number;
  };
}

export interface RecommendationFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type RecommendationResult = RecommendationSuccess | RecommendationFailure;
