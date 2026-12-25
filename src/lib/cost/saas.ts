import { formatInr, RATE_CARD } from "@/config/rate-card";
import type { CostOptionBreakdown, SharedCharges } from "@/types/cost";
import { roundCurrency } from "@/lib/cost/shared";

/**
 * Calculates monthly SaaS expenditure:
 *   subscription = users × ₹150/user/month
 *
 * Adds storage and data transfer charges consistently for academic parity,
 * with a clear disclaimer that real-world SaaS vendors often bundle these.
 */
export function calculateSaaSCost(
  users: number,
  sharedCharges: SharedCharges
): CostOptionBreakdown {
  const ratePerUser = RATE_CARD.saas.monthlyPerUserInr;
  const computeCost = roundCurrency(users * ratePerUser);
  const totalMonthlyCost = roundCurrency(
    computeCost + sharedCharges.storageCost + sharedCharges.dataTransferCost
  );

  return {
    id: "saas",
    label: "SaaS Subscription",
    shortLabel: "SaaS",
    category: "SaaS",
    computeCost,
    storageCost: sharedCharges.storageCost,
    dataTransferCost: sharedCharges.dataTransferCost,
    totalMonthlyCost,
    instanceCount: null,
    unitCapacityRps: null,
    selectedTierName: "Unlimited (Per-User)",
    formulaSummary: `${users.toLocaleString("en-IN")} users × ${formatInr(ratePerUser)}/user/month`,
    assumptions: [
      `The ${formatInr(ratePerUser)}/user/month rate represents the complete application subscription (unlimited request capacity on the ABES rate card).`,
      "Storage and data transfer charges are added here as a simplified academic comparison assumption so all five options carry identical infrastructure inputs — not an assertion about every real-world SaaS provider.",
      "Total cost scales linearly with user count, so large user bases can make SaaS pricier than self-managed compute.",
    ],
  };
}
