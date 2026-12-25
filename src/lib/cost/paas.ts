import {
  formatInr,
  getEffectiveCapacityRps,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import type { CostOptionBreakdown, SharedCharges } from "@/types/cost";
import {
  calculateRequiredInstances,
  roundCurrency,
} from "@/lib/cost/shared";

/**
 * Calculates the fixed peak-provisioning baseline for PaaS:
 *   instances = max(1, ceil(peakRps / (150 × 0.70)))
 *   compute   = instances × ₹6/hr × 720 hrs
 *
 * NOTE: Hourly elastic scaling is intentionally deferred to Phase 5.
 */
export function calculatePaaSCost(
  peakRps: number,
  sharedCharges: SharedCharges
): CostOptionBreakdown {
  const { hourlyRateInr, capacityRps } = RATE_CARD.paas;
  const { monthlyHours, targetUtilisation, minInstances } = SYSTEM_PARAMETERS;
  const effectiveCapacity = getEffectiveCapacityRps(capacityRps);
  const instanceCount = calculateRequiredInstances(peakRps, capacityRps);

  const computeCost = roundCurrency(
    instanceCount * hourlyRateInr * monthlyHours
  );
  const totalMonthlyCost = roundCurrency(
    computeCost + sharedCharges.storageCost + sharedCharges.dataTransferCost
  );

  return {
    id: "paas",
    label: "PaaS (Fixed Peak Baseline)",
    shortLabel: "PaaS",
    category: "PaaS",
    computeCost,
    storageCost: sharedCharges.storageCost,
    dataTransferCost: sharedCharges.dataTransferCost,
    totalMonthlyCost,
    instanceCount,
    unitCapacityRps: capacityRps,
    selectedTierName: RATE_CARD.paas.name,
    formulaSummary: `${instanceCount} × ${formatInr(hourlyRateInr)}/hr × ${monthlyHours} hrs`,
    assumptions: [
      `Fixed peak-provisioning baseline: all ${instanceCount} instance(s) run for ${monthlyHours} hours/month (24-hour elastic scaling is added in Phase 5).`,
      `Sized at ${Math.round(targetUtilisation * 100)}% target utilisation (${effectiveCapacity} effective req/s per instance), minimum ${minInstances} instance.`,
      "Managed runtime eliminates OS patching and VM administration effort.",
    ],
  };
}
