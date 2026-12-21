/**
 * Core TypeScript types for CloudWise workload inputs, templates, and validation.
 *
 * Keeping types in a dedicated file lets the UI, validation functions,
 * future recommendation/cost engines (Phases 3–5), and API routes share
 * one strict contract.
 */

export type WorkloadTemplateId =
  | "college-erp"
  | "food-delivery"
  | "ecommerce"
  | "student-portal"
  | "custom";

export type WorkloadType =
  | "campus-erp"
  | "food-delivery"
  | "ecommerce"
  | "student-portal"
  | "web-app"
  | "api-backend"
  | "saas-product";

export interface WorkloadTypeOption {
  readonly value: WorkloadType;
  readonly label: string;
  readonly description: string;
}

/**
 * Validated, strongly-typed numeric workload payload.
 * Ready to be sent to backend APIs (e.g., POST /api/estimate in Phase 4).
 */
export interface WorkloadInput {
  projectName: string;
  users: number;
  avgRps: number;
  peakRps: number;
  storageGb: number;
  dataTransferGb: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  workloadType: WorkloadType;
  templateId: WorkloadTemplateId;
  /** Exactly 24 hourly traffic values in req/s, indexed 0 (00:00) to 23 (23:00) */
  hourlyTraffic: number[];
}

/**
 * String-backed form state used while the user is typing.
 * Keeping inputs as strings avoids weird jumps (like "" turning into 0)
 * and lets our validator report exact errors for empty or invalid text.
 */
export interface WorkloadFormState {
  projectName: string;
  users: string;
  avgRps: string;
  peakRps: string;
  storageGb: string;
  dataTransferGb: string;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  workloadType: WorkloadType;
  templateId: WorkloadTemplateId;
  hourlyTraffic: string[];
}

export interface WorkloadTemplate {
  readonly id: WorkloadTemplateId;
  readonly name: string;
  readonly shortTag: string;
  readonly description: string;
  readonly highlights: string;
  /** Clearly illustrative sample values — NOT official ABES parameters */
  readonly sample: WorkloadInput;
}

export interface WorkloadFieldErrors {
  projectName?: string;
  users?: string;
  avgRps?: string;
  peakRps?: string;
  storageGb?: string;
  dataTransferGb?: string;
  workloadType?: string;
  hourlyTrafficSummary?: string;
  hourlyTraffic: Array<string | null>;
}

export interface WorkloadValidationResult {
  valid: boolean;
  data: WorkloadInput | null;
  errors: WorkloadFieldErrors;
  errorCount: number;
}

export interface TrafficStats {
  peakRps: number;
  peakHour: number;
  averageRps: number;
  minRps: number;
  totalRpsSum: number;
}
