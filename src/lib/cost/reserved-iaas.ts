import {
  formatInr,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import type {
  CostOptionBreakdown,
  IaasTierComparison,
} from "@/types/cost";

/**
 * Builds the Reserved IaaS monthly cost breakdown by applying the official
 * ABES discount (40% off -> multiplier 0.60) to the same VM tier and count
 * used for On-Demand IaaS.
 */
export function buildReservedIaasBreakdown(
  selectedTier: IaasTierComparison
): CostOptionBreakdown {
  const { monthlyHours } = SYSTEM_PARAMETERS;
  const discountPct = Math.round(RATE_CARD.reservedIaas.discountFraction * 100);
  const multiplier = RATE_CARD.reservedIaas.priceMultiplier;

  return {
    id: "iaas-reserved",
    label: `Reserved IaaS (${discountPct}% off)`,
    shortLabel: "Reserved IaaS",
    category: "IaaS",
    computeCost: selectedTier.reservedComputeCost,
    storageCost: selectedTier.storageCost,
    dataTransferCost: selectedTier.dataTransferCost,
    totalMonthlyCost: selectedTier.reservedTotalCost,
    instanceCount: selectedTier.instanceCount,
    unitCapacityRps: selectedTier.capacityRps,
    selectedTierName: selectedTier.tierName,
    formulaSummary: `${selectedTier.instanceCount} × ${selectedTier.tierName} (${formatInr(selectedTier.hourlyRateInr)}/hr) × ${monthlyHours} hrs × ${multiplier.toFixed(2)}`,
    assumptions: [
      `Applies the official ${discountPct}% Reserved IaaS discount to compute only (storage and egress remain at standard rates).`,
      `Uses the exact same VM tier (${selectedTier.tierName}) and count (${selectedTier.instanceCount}) as On-Demand IaaS for an apples-to-apples comparison.`,
      "Assumes steady baseline demand justifying a reserved commitment (mixed Reserved + On-Demand planning arrives in Phase 8).",
    ],
  };
}
