/**
 * Official ABES Engineering College Cloud Rate Card & System Parameters
 * Problem Statement 2 — CloudWise
 *
 * IMPORTANT: All prices are fictional academic rates from the official
 * ABES rate card (in Indian Rupees, ₹). Do NOT replace with real AWS,
 * Azure, or GCP pricing, and do NOT modify values without updating the
 * official specification.
 */

export interface IaaSTier {
  readonly id: "small" | "medium" | "large";
  readonly name: string;
  readonly hourlyRateInr: number;
  readonly capacityRps: number;
  readonly description: string;
}

export const SYSTEM_PARAMETERS = {
  /** Number of days in one standard billing month */
  billingDaysPerMonth: 30,
  /** Total hours per month (30 days × 24 hours) */
  monthlyHours: 720,
  /** Target utilisation factor (70%) used for safe instance sizing */
  targetUtilisation: 0.7,
  /** Never allow instance count to drop below 1 */
  minInstances: 1,
  /** Hours required before newly requested instances become available */
  scaleUpDelayHours: 1,
  /** Currency metadata for display formatting */
  currency: "INR" as const,
  currencySymbol: "₹" as const,
} as const;

export const IAAS_TIERS: readonly IaaSTier[] = [
  {
    id: "small",
    name: "IaaS Small",
    hourlyRateInr: 4,
    capacityRps: 100,
    description: "Entry VM suitable for lightweight APIs and low-traffic student projects.",
  },
  {
    id: "medium",
    name: "IaaS Medium",
    hourlyRateInr: 8,
    capacityRps: 200,
    description: "Balanced VM for growing web applications and moderate steady load.",
  },
  {
    id: "large",
    name: "IaaS Large",
    hourlyRateInr: 16,
    capacityRps: 400,
    description: "High-capacity VM for heavy workloads or consolidated compute nodes.",
  },
] as const;

export const RATE_CARD = {
  iaas: IAAS_TIERS,
  reservedIaas: {
    name: "Reserved IaaS",
    /** 40% discount relative to on-demand VM hourly pricing */
    discountFraction: 0.4,
    /** Multiplier applied to on-demand cost (1 - 0.40 = 0.60) */
    priceMultiplier: 0.6,
    note: "40% discount; capacity matches the selected IaaS VM tier.",
  },
  paas: {
    name: "PaaS Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
    note: "Managed runtime — no OS patching or VM administration required.",
  },
  saas: {
    name: "SaaS",
    monthlyPerUserInr: 150,
    capacityLabel: "Unlimited",
    note: "Subscription billed per active user; provider manages the full stack.",
  },
  onPremise: {
    name: "On-Premise",
    hardwareCostInr: 240_000,
    amortisationMonths: 36,
    monthlyUpkeepInr: 3_000,
    capacityRps: 400,
    note: "Hardware amortised over 36 months plus ₹3,000/month power & upkeep.",
  },
  storage: {
    name: "Storage",
    monthlyPerGbInr: 2,
    note: "Persistent disk / object storage billed per GB per month.",
  },
  dataTransferOut: {
    name: "Data Transfer Out",
    perGbInr: 5,
    note: "Outbound internet egress traffic billed per GB transferred.",
  },
} as const;

/**
 * Helper to compute the monthly base cost of on-premise hardware + upkeep.
 * ₹2,40,000 / 36 + ₹3,000 = ₹9,666.67 / month (before storage & egress).
 */
export function getOnPremiseMonthlyComputeCost(): number {
  return (
    RATE_CARD.onPremise.hardwareCostInr /
      RATE_CARD.onPremise.amortisationMonths +
    RATE_CARD.onPremise.monthlyUpkeepInr
  );
}

/**
 * Helper to compute effective capacity per instance at the 70% target utilisation.
 */
export function getEffectiveCapacityRps(rawCapacityRps: number): number {
  return rawCapacityRps * SYSTEM_PARAMETERS.targetUtilisation;
}

/**
 * Formats an INR currency value consistently across the app (Indian numbering system).
 */
export function formatInr(amount: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
  }).format(amount);
}
