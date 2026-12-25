import {
  formatInr,
  getEffectiveCapacityRps,
  getOnPremiseMonthlyComputeCost,
  RATE_CARD,
} from "@/config/rate-card";
import type { CostOptionBreakdown, SharedCharges } from "@/types/cost";
import { roundCurrency } from "@/lib/cost/shared";

/**
 * Calculates monthly On-Premise expenditure using the official amortised formula:
 *   monthlyCompute = ₹2,40,000 / 36 + ₹3,000 = ₹9,666.67/month
 *
 * Adds shared storage and data transfer charges according to the academic model.
 */
export function calculateOnPremiseCost(
  peakRps: number,
  sharedCharges: SharedCharges
): {
  breakdown: CostOptionBreakdown;
  warning: string | null;
} {
  const { hardwareCostInr, amortisationMonths, monthlyUpkeepInr, capacityRps } =
    RATE_CARD.onPremise;
  const effectiveCapacity = getEffectiveCapacityRps(capacityRps);
  const computeCost = roundCurrency(getOnPremiseMonthlyComputeCost());
  const totalMonthlyCost = roundCurrency(
    computeCost + sharedCharges.storageCost + sharedCharges.dataTransferCost
  );

  let warning: string | null = null;
  if (peakRps > capacityRps) {
    warning = `On-premise capacity warning: peak traffic (${peakRps} req/s) exceeds a single unit's raw capacity (${capacityRps} req/s). The monthly figure reflects one amortised server per the ABES formula; additional hardware would be required in production.`;
  } else if (peakRps > effectiveCapacity) {
    warning = `On-premise headroom note: peak traffic (${peakRps} req/s) exceeds the 70% target utilisation threshold (${effectiveCapacity} req/s) of one ${capacityRps} req/s server, though it remains within raw capacity.`;
  }

  const breakdown: CostOptionBreakdown = {
    id: "on-premise",
    label: "On-Premise (Amortised)",
    shortLabel: "On-Premise",
    category: "On-Premise",
    computeCost,
    storageCost: sharedCharges.storageCost,
    dataTransferCost: sharedCharges.dataTransferCost,
    totalMonthlyCost,
    instanceCount: 1,
    unitCapacityRps: capacityRps,
    selectedTierName: `${capacityRps} req/s Server`,
    formulaSummary: `${formatInr(hardwareCostInr)} ÷ ${amortisationMonths} mo + ${formatInr(monthlyUpkeepInr)}/mo`,
    assumptions: [
      `Monthly amortised hardware cost (${formatInr(hardwareCostInr / amortisationMonths, 2)}/mo over ${amortisationMonths} months) plus ${formatInr(monthlyUpkeepInr)}/mo upkeep.`,
      "Storage and outbound data transfer charges are included per the consistent academic comparison model.",
      "Does not include dedicated IT engineer salaries, backup generators, or emergency hardware replacement costs.",
    ],
  };

  return { breakdown, warning };
}
