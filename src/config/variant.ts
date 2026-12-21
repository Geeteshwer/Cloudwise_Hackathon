/**
 * Personal Variant Configuration (Roll Number ending in 64)
 *
 * IMPORTANT: The official ABES personal variant mapping for roll suffix "64"
 * has NOT been provided yet. We intentionally do NOT invent or assume any
 * variant multipliers, extra constraints, or parameter overrides.
 *
 * Once you receive the official mapping sheet, update ONLY this file so that
 * your custom variant flows cleanly through the calculators and /api/health.
 */

export interface VariantConfig {
  /** Last two digits of the student's university roll number */
  readonly rollNumberSuffix: string;
  /** False until the official college variant mapping is supplied */
  readonly isMapped: boolean;
  /** Human-readable status shown on the Dashboard and About page */
  readonly statusLabel: string;
  /** Explanatory note for evaluators and future updates */
  readonly note: string;
  /**
   * Placeholder multipliers/overrides — intentionally neutral (identity values)
   * until the official mapping is provided.
   */
  readonly overrides: {
    readonly trafficMultiplier: number;
    readonly targetUtilisationOverride: number | null;
    readonly scaleUpDelayOverrideHours: number | null;
    readonly storageMultiplier: number;
    readonly dataTransferMultiplier: number;
  };
}

export const STUDENT_VARIANT: VariantConfig = {
  rollNumberSuffix: "64",
  isMapped: false,
  statusLabel: "Awaiting official mapping for suffix 64",
  note: "All calculations currently use the baseline official ABES rate card and system parameters without any assumed variant changes.",
  overrides: {
    trafficMultiplier: 1,
    targetUtilisationOverride: null,
    scaleUpDelayOverrideHours: null,
    storageMultiplier: 1,
    dataTransferMultiplier: 1,
  },
} as const;
