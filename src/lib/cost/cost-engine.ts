import { SYSTEM_PARAMETERS } from "@/config/rate-card";
import type { CostComparisonResult, CostOptionBreakdown } from "@/types/cost";
import type { WorkloadInput } from "@/types/workload";
import {
  buildOnDemandIaasBreakdown,
  calculateIaasTierMatrix,
} from "@/lib/cost/iaas";
import { buildReservedIaasBreakdown } from "@/lib/cost/reserved-iaas";
import { calculatePaaSCost } from "@/lib/cost/paas";
import { calculateSaaSCost } from "@/lib/cost/saas";
import { calculateOnPremiseCost } from "@/lib/cost/on-premise";
import {
  calculateSharedCharges,
  collectCostInputErrors,
  roundCurrency,
} from "@/lib/cost/shared";

/**
 * Pure, React-independent Monthly Cost Calculator (Phase 4).
 *
 * Computes all five official ABES rate-card comparisons from one WorkloadInput:
 *   1. On-Demand IaaS (cheapest VM tier across Small / Medium / Large)
 *   2. Reserved IaaS (40% compute discount on the same VM tier)
 *   3. PaaS (fixed peak-provisioning baseline)
 *   4. SaaS (per-user subscription + academic storage/egress parity)
 *   5. On-Premise (amortised 36-month hardware + monthly upkeep)
 */
export function calculateMonthlyCosts(
  input: WorkloadInput
): CostComparisonResult {
  const errors = collectCostInputErrors(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  try {
    const sharedCharges = calculateSharedCharges(
      input.storageGb,
      input.dataTransferGb
    );

    const { matrix: iaasTierMatrix, selectedTier } = calculateIaasTierMatrix(
      input.peakRps,
      sharedCharges
    );

    const onDemandIaas = buildOnDemandIaasBreakdown(selectedTier);
    const reservedIaas = buildReservedIaasBreakdown(selectedTier);
    const paas = calculatePaaSCost(input.peakRps, sharedCharges);
    const saas = calculateSaaSCost(input.users, sharedCharges);
    const onPremiseResult = calculateOnPremiseCost(input.peakRps, sharedCharges);

    const options: CostOptionBreakdown[] = [
      onDemandIaas,
      reservedIaas,
      paas,
      saas,
      onPremiseResult.breakdown,
    ];

    // Safety check: guarantee no NaN / Infinity ever leaks out
    for (const option of options) {
      if (
        !Number.isFinite(option.computeCost) ||
        !Number.isFinite(option.storageCost) ||
        !Number.isFinite(option.dataTransferCost) ||
        !Number.isFinite(option.totalMonthlyCost)
      ) {
        return {
          ok: false,
          errors: [`Calculation produced a non-finite cost for ${option.label}.`],
        };
      }
    }

    let cheapestOption = options[0];
    let mostExpensiveOption = options[0];
    for (let i = 1; i < options.length; i += 1) {
      if (options[i].totalMonthlyCost < cheapestOption.totalMonthlyCost) {
        cheapestOption = options[i];
      }
      if (options[i].totalMonthlyCost > mostExpensiveOption.totalMonthlyCost) {
        mostExpensiveOption = options[i];
      }
    }

    const savingsAmount = roundCurrency(
      mostExpensiveOption.totalMonthlyCost - cheapestOption.totalMonthlyCost
    );
    const savingsPercentage =
      mostExpensiveOption.totalMonthlyCost > 0
        ? Math.round(
            (savingsAmount / mostExpensiveOption.totalMonthlyCost) * 1000
          ) / 10
        : 0;

    const warnings: string[] = [];
    if (onPremiseResult.warning) {
      warnings.push(onPremiseResult.warning);
    }

    const academicNotes: string[] = [
      "All prices use the fictional official ABES rate card (src/config/rate-card.ts) in Indian Rupees (₹), never real AWS/Azure/GCP rates.",
      "Phase 4 uses fixed peak provisioning for IaaS and PaaS across all 720 hours/month. Hourly elastic scaling and SLA breach analysis arrive in Phase 5.",
      "SaaS includes storage and data transfer charges alongside the per-user subscription purely as a simplified academic comparison assumption.",
      "Personal roll-number variant (suffix 64) remains neutral until the official mapping sheet is supplied.",
    ];

    return {
      ok: true,
      options,
      iaasTierMatrix,
      selectedIaasTier: selectedTier,
      sharedCharges,
      cheapestOption,
      mostExpensiveOption,
      savingsVsMostExpensive: {
        amountInr: savingsAmount,
        percentage: savingsPercentage,
      },
      systemParametersUsed: {
        monthlyHours: SYSTEM_PARAMETERS.monthlyHours,
        billingDaysPerMonth: SYSTEM_PARAMETERS.billingDaysPerMonth,
        targetUtilisation: SYSTEM_PARAMETERS.targetUtilisation,
        minInstances: SYSTEM_PARAMETERS.minInstances,
      },
      warnings,
      academicNotes,
    };
  } catch (err) {
    return {
      ok: false,
      errors: [
        err instanceof Error
          ? err.message
          : "Unexpected error during cost calculation.",
      ],
    };
  }
}
