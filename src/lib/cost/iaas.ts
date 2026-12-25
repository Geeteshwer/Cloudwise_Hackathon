import {
  formatInr,
  getEffectiveCapacityRps,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import type {
  CostOptionBreakdown,
  IaasTierComparison,
  SharedCharges,
} from "@/types/cost";
import {
  calculateRequiredInstances,
  roundCurrency,
} from "@/lib/cost/shared";

/**
 * Evaluates all three official ABES IaaS VM tiers (Small, Medium, Large)
 * using identical peak-provisioning assumptions so comparisons are fair.
 */
export function calculateIaasTierMatrix(
  peakRps: number,
  sharedCharges: SharedCharges
): {
  matrix: IaasTierComparison[];
  selectedTier: IaasTierComparison;
} {
  const { monthlyHours } = SYSTEM_PARAMETERS;
  const reservedMultiplier = RATE_CARD.reservedIaas.priceMultiplier;

  const provisional: IaasTierComparison[] = RATE_CARD.iaas.map((tier) => {
    const instanceCount = calculateRequiredInstances(peakRps, tier.capacityRps);
    const onDemandComputeCost = roundCurrency(
      instanceCount * tier.hourlyRateInr * monthlyHours
    );
    const reservedComputeCost = roundCurrency(
      onDemandComputeCost * reservedMultiplier
    );

    return {
      tierId: tier.id,
      tierName: tier.name,
      hourlyRateInr: tier.hourlyRateInr,
      capacityRps: tier.capacityRps,
      effectiveCapacityRps: getEffectiveCapacityRps(tier.capacityRps),
      instanceCount,
      onDemandComputeCost,
      reservedComputeCost,
      storageCost: sharedCharges.storageCost,
      dataTransferCost: sharedCharges.dataTransferCost,
      onDemandTotalCost: roundCurrency(
        onDemandComputeCost +
          sharedCharges.storageCost +
          sharedCharges.dataTransferCost
      ),
      reservedTotalCost: roundCurrency(
        reservedComputeCost +
          sharedCharges.storageCost +
          sharedCharges.dataTransferCost
      ),
      isSelected: false,
    };
  });

  // Select the most economical VM tier (ties broken by fewer instances, then lower hourly rate)
  let best = provisional[0];
  for (let i = 1; i < provisional.length; i += 1) {
    const candidate = provisional[i];
    if (
      candidate.onDemandTotalCost < best.onDemandTotalCost ||
      (candidate.onDemandTotalCost === best.onDemandTotalCost &&
        candidate.instanceCount < best.instanceCount) ||
      (candidate.onDemandTotalCost === best.onDemandTotalCost &&
        candidate.instanceCount === best.instanceCount &&
        candidate.hourlyRateInr < best.hourlyRateInr)
    ) {
      best = candidate;
    }
  }

  const matrix = provisional.map((entry) => ({
    ...entry,
    isSelected: entry.tierId === best.tierId,
  }));
  const selectedTier = matrix.find((entry) => entry.isSelected) ?? matrix[0];

  return { matrix, selectedTier };
}

/**
 * Builds the On-Demand IaaS monthly cost breakdown from the selected VM tier.
 */
export function buildOnDemandIaasBreakdown(
  selectedTier: IaasTierComparison
): CostOptionBreakdown {
  const { monthlyHours, targetUtilisation } = SYSTEM_PARAMETERS;

  return {
    id: "iaas-on-demand",
    label: "On-Demand IaaS",
    shortLabel: "On-Demand IaaS",
    category: "IaaS",
    computeCost: selectedTier.onDemandComputeCost,
    storageCost: selectedTier.storageCost,
    dataTransferCost: selectedTier.dataTransferCost,
    totalMonthlyCost: selectedTier.onDemandTotalCost,
    instanceCount: selectedTier.instanceCount,
    unitCapacityRps: selectedTier.capacityRps,
    selectedTierName: selectedTier.tierName,
    formulaSummary: `${selectedTier.instanceCount} × ${selectedTier.tierName} (${formatInr(selectedTier.hourlyRateInr)}/hr) × ${monthlyHours} hrs`,
    assumptions: [
      `Fixed peak provisioning baseline: VMs run all ${monthlyHours} hours/month (elastic scaling is simulated in Phase 5).`,
      `Sized for ${Math.round(targetUtilisation * 100)}% target utilisation (${selectedTier.effectiveCapacityRps} effective req/s per VM), minimum ${SYSTEM_PARAMETERS.minInstances} VM.`,
      `Selected ${selectedTier.tierName} as the lowest-cost VM tier across Small, Medium, and Large under identical workload inputs.`,
    ],
  };
}
