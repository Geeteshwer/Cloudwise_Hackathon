import {
  getEffectiveCapacityRps,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import {
  calculateRequiredInstances,
  calculateSharedCharges,
  roundCurrency,
} from "@/lib/cost/shared";
import { calculateIaasTierMatrix } from "@/lib/cost/iaas";
import type {
  HourlyScalingRow,
  ScalingAction,
  ScalingComputeProfile,
  ScalingComputeProfileId,
  ScalingSimulationResult,
  StrategySummary,
} from "@/types/scaling";
import type { WorkloadInput } from "@/types/workload";

const HOURS_IN_DAY = 24;

/**
 * Hourly-billed compute profiles derived directly from src/config/rate-card.ts.
 * (SaaS and On-Premise are not hourly auto-scaled pools in this simulator.)
 */
export function getScalingComputeProfiles(): ScalingComputeProfile[] {
  const iaasProfiles: ScalingComputeProfile[] = RATE_CARD.iaas.map((tier) => ({
    id: `iaas-${tier.id}` as ScalingComputeProfileId,
    name: tier.name,
    shortName: tier.name,
    category: "IaaS",
    hourlyRateInr: tier.hourlyRateInr,
    rawCapacityRps: tier.capacityRps,
    effectiveCapacityRps: getEffectiveCapacityRps(tier.capacityRps),
  }));

  const paasProfile: ScalingComputeProfile = {
    id: "paas",
    name: RATE_CARD.paas.name,
    shortName: "PaaS",
    category: "PaaS",
    hourlyRateInr: RATE_CARD.paas.hourlyRateInr,
    rawCapacityRps: RATE_CARD.paas.capacityRps,
    effectiveCapacityRps: getEffectiveCapacityRps(RATE_CARD.paas.capacityRps),
  };

  return [...iaasProfiles, paasProfile];
}

export function getComputeProfileById(
  id: ScalingComputeProfileId
): ScalingComputeProfile | null {
  return getScalingComputeProfiles().find((p) => p.id === id) ?? null;
}

/**
 * Picks the default compute profile for a workload using the Phase 4 cost engine's
 * cheapest IaaS VM tier (or PaaS if requested).
 */
export function getDefaultProfileForWorkload(
  workload: WorkloadInput
): ScalingComputeProfile {
  const peakFromCurve =
    Array.isArray(workload.hourlyTraffic) && workload.hourlyTraffic.length > 0
      ? Math.max(...workload.hourlyTraffic.filter(Number.isFinite), 0)
      : workload.peakRps;

  const shared = calculateSharedCharges(
    Math.max(0, Number.isFinite(workload.storageGb) ? workload.storageGb : 0),
    Math.max(
      0,
      Number.isFinite(workload.dataTransferGb) ? workload.dataTransferGb : 0
    )
  );
  const { selectedTier } = calculateIaasTierMatrix(peakFromCurve, shared);
  const matched = getComputeProfileById(
    `iaas-${selectedTier.tierId}` as ScalingComputeProfileId
  );
  return matched ?? getScalingComputeProfiles()[0];
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function roundPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(100, value)) * 10) / 10;
}

function validateSimulationInput(
  hourlyTraffic: unknown,
  storageGb: number,
  dataTransferGb: number
): string[] {
  const errors: string[] = [];

  if (!Array.isArray(hourlyTraffic) || hourlyTraffic.length !== HOURS_IN_DAY) {
    errors.push(
      `hourlyTraffic must contain exactly ${HOURS_IN_DAY} hourly values (00:00 to 23:00).`
    );
  } else {
    for (let hour = 0; hour < HOURS_IN_DAY; hour += 1) {
      const val = hourlyTraffic[hour];
      if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
        errors.push(
          `hourlyTraffic[${hour}] (${formatHour(hour)}) must be a finite number >= 0.`
        );
      }
    }
  }

  if (typeof storageGb !== "number" || !Number.isFinite(storageGb) || storageGb < 0) {
    errors.push("storageGb must be a finite number >= 0.");
  }

  if (
    typeof dataTransferGb !== "number" ||
    !Number.isFinite(dataTransferGb) ||
    dataTransferGb < 0
  ) {
    errors.push("dataTransferGb must be a finite number >= 0.");
  }

  return errors;
}

export interface RunScalingOptions {
  readonly projectName: string;
  readonly hourlyTraffic: readonly number[];
  readonly storageGb: number;
  readonly dataTransferGb: number;
  readonly profileId?: ScalingComputeProfileId;
}

/**
 * Pure, causal 24-hour Elastic Scaling Simulator (Phase 5).
 *
 * Key guarantees:
 * 1. NEVER peeks at future hours (hourlyTraffic[h+1] is never read at hour h).
 * 2. Applies SYSTEM_PARAMETERS.scaleUpDelayHours (1 hour) before newly requested
 *    instances become available to serve traffic.
 * 3. Scales down safely when demand drops while never going below minInstances (1).
 * 4. Multiplies the 24-hour daily cycle by billingDaysPerMonth (30) to stay
 *    100% consistent with the 720-hour monthly billing period.
 * 5. Clearly separates compute-only costs from complete infrastructure costs.
 */
export function runScalingSimulation(
  options: RunScalingOptions
): ScalingSimulationResult {
  const inputErrors = validateSimulationInput(
    options.hourlyTraffic,
    options.storageGb,
    options.dataTransferGb
  );
  if (inputErrors.length > 0) {
    return { ok: false, errors: inputErrors };
  }

  const profiles = getScalingComputeProfiles();
  const profile = options.profileId
    ? getComputeProfileById(options.profileId)
    : (() => {
        const peak = Math.max(...options.hourlyTraffic);
        const shared = calculateSharedCharges(
          options.storageGb,
          options.dataTransferGb
        );
        const { selectedTier } = calculateIaasTierMatrix(peak, shared);
        return getComputeProfileById(
          `iaas-${selectedTier.tierId}` as ScalingComputeProfileId
        );
      })();

  if (!profile) {
    return {
      ok: false,
      errors: [
        `Unknown compute profile "${String(options.profileId)}". Allowed: ${profiles
          .map((p) => p.id)
          .join(", ")}.`,
      ],
    };
  }

  const {
    billingDaysPerMonth,
    monthlyHours,
    targetUtilisation,
    minInstances,
    scaleUpDelayHours,
  } = SYSTEM_PARAMETERS;

  const sharedCharges = calculateSharedCharges(
    options.storageGb,
    options.dataTransferGb
  );

  // Fixed provisioning baseline: sized once for the 24-hour peak, running all 24 hrs/day
  const peakDemandRps = Math.max(...options.hourlyTraffic);
  const fixedInstances = calculateRequiredInstances(
    peakDemandRps,
    profile.rawCapacityRps
  );

  // Pending scale-up launches indexed by the hour when they finish booting
  const pendingArrivals = new Map<number, number>();

  let currentRunningInstances = calculateRequiredInstances(
    options.hourlyTraffic[0],
    profile.rawCapacityRps
  );

  const hourlyRows: HourlyScalingRow[] = [];
  const slaBreachHoursList: number[] = [];

  // Running totals for summary metrics (avoid rounding until the end)
  let elasticDailyInstanceHours = 0;
  let fixedDailyInstanceHours = 0;
  let elasticEffectiveCapSum = 0;
  let elasticServedDemandSum = 0;
  let fixedEffectiveCapSum = 0;
  let fixedServedDemandSum = 0;
  let elasticTotalUnmetRps = 0;
  let fixedTotalUnmetRps = 0;
  let fixedSlaBreachHours = 0;

  let elasticPeakRunning = 0;
  let elasticMinRunning = Number.POSITIVE_INFINITY;

  for (let hour = 0; hour < HOURS_IN_DAY; hour += 1) {
    const demandRps = options.hourlyTraffic[hour];
    const requiredInstances = calculateRequiredInstances(
      demandRps,
      profile.rawCapacityRps
    );

    let action: ScalingAction = "steady";
    let actionNote = "Capacity matches current demand.";
    let scaleUpArrivedThisHour = false;

    if (hour === 0) {
      action = "initial";
      actionNote = `Started warm with ${currentRunningInstances} instance(s) for initial demand.`;
    } else {
      // Step 1: Bring online any scale-up requested `scaleUpDelayHours` ago
      const arrivingTarget = pendingArrivals.get(hour);
      if (arrivingTarget !== undefined) {
        pendingArrivals.delete(hour);
        if (arrivingTarget > currentRunningInstances) {
          currentRunningInstances = arrivingTarget;
          scaleUpArrivedThisHour = true;
          action = "scale-up-arrived";
          actionNote = `New capacity came online (${currentRunningInstances} running) after ${scaleUpDelayHours}h delay.`;
        }
      }

      // Step 2: Check whether we can scale down safely (never below minInstances)
      if (!scaleUpArrivedThisHour && requiredInstances < currentRunningInstances) {
        const previous = currentRunningInstances;
        currentRunningInstances = Math.max(minInstances, requiredInstances);
        action = "scale-down";
        actionNote = `Scaled down safely from ${previous} to ${currentRunningInstances} instance(s).`;
      }

      // Step 3: If current demand STILL exceeds running instances, queue a scale-up
      // (it will ONLY become available at hour + scaleUpDelayHours)
      if (requiredInstances > currentRunningInstances) {
        const arrivalHour = hour + scaleUpDelayHours;
        const existingQueued = pendingArrivals.get(arrivalHour) ?? 0;
        if (requiredInstances > existingQueued) {
          pendingArrivals.set(arrivalHour, requiredInstances);
        }
        action = "scale-up-requested";
        actionNote =
          arrivalHour < HOURS_IN_DAY
            ? `Requested scale-up to ${requiredInstances}; available at ${formatHour(arrivalHour)} (${scaleUpDelayHours}h delay).`
            : `Requested scale-up to ${requiredInstances}; finishes booting after 23:00 window (${scaleUpDelayHours}h delay).`;
      }
    }

    // Track pending scale-up target visible for this hour (if any)
    let pendingScaleUpTarget: number | null = null;
    for (const target of pendingArrivals.values()) {
      if (pendingScaleUpTarget === null || target > pendingScaleUpTarget) {
        pendingScaleUpTarget = target;
      }
    }

    // Never allow instance count below minimum (1)
    const elasticInstances = Math.max(minInstances, currentRunningInstances);
    const elasticAvailableCapacityRps = roundCurrency(
      elasticInstances * profile.effectiveCapacityRps
    );
    const elasticRawCapacityRps = roundCurrency(
      elasticInstances * profile.rawCapacityRps
    );

    const isSlaBreach = demandRps > elasticAvailableCapacityRps;
    const unmetCapacityRps = roundCurrency(
      Math.max(0, demandRps - elasticAvailableCapacityRps)
    );
    if (isSlaBreach) {
      slaBreachHoursList.push(hour);
    }

    const elasticServed = Math.min(demandRps, elasticAvailableCapacityRps);
    const elasticUtilisationPct =
      elasticAvailableCapacityRps > 0
        ? roundPct((elasticServed / elasticAvailableCapacityRps) * 100)
        : 0;
    const elasticWastePct = roundPct(100 - elasticUtilisationPct);
    const elasticHourlyCostInr = roundCurrency(
      elasticInstances * profile.hourlyRateInr
    );

    // Fixed baseline metrics at the exact same hour
    const fixedAvailableCapacityRps = roundCurrency(
      fixedInstances * profile.effectiveCapacityRps
    );
    const fixedServed = Math.min(demandRps, fixedAvailableCapacityRps);
    const fixedUtilisationPct =
      fixedAvailableCapacityRps > 0
        ? roundPct((fixedServed / fixedAvailableCapacityRps) * 100)
        : 0;
    const fixedWastePct = roundPct(100 - fixedUtilisationPct);
    const fixedHourlyCostInr = roundCurrency(
      fixedInstances * profile.hourlyRateInr
    );
    const fixedUnmet = Math.max(0, demandRps - fixedAvailableCapacityRps);
    if (fixedUnmet > 0) fixedSlaBreachHours += 1;

    // Accumulate daily sums
    elasticDailyInstanceHours += elasticInstances;
    fixedDailyInstanceHours += fixedInstances;
    elasticEffectiveCapSum += elasticAvailableCapacityRps;
    elasticServedDemandSum += elasticServed;
    fixedEffectiveCapSum += fixedAvailableCapacityRps;
    fixedServedDemandSum += fixedServed;
    elasticTotalUnmetRps += unmetCapacityRps;
    fixedTotalUnmetRps += fixedUnmet;

    if (elasticInstances > elasticPeakRunning) {
      elasticPeakRunning = elasticInstances;
    }
    if (elasticInstances < elasticMinRunning) {
      elasticMinRunning = elasticInstances;
    }

    hourlyRows.push({
      hour,
      hourLabel: formatHour(hour),
      demandRps,
      requiredInstances,
      elasticInstances,
      elasticAvailableCapacityRps,
      elasticRawCapacityRps,
      elasticUtilisationPct,
      elasticWastePct,
      elasticHourlyCostInr,
      fixedInstances,
      fixedAvailableCapacityRps,
      fixedUtilisationPct,
      fixedWastePct,
      fixedHourlyCostInr,
      isSlaBreach,
      unmetCapacityRps,
      action,
      actionNote,
      pendingScaleUpTarget,
    });
  }

  // Extrapolate daily 24-hour cycle cleanly to 30 days (720 hours)
  const elasticMonthlyInstanceHours =
    elasticDailyInstanceHours * billingDaysPerMonth;
  const fixedMonthlyInstanceHours =
    fixedDailyInstanceHours * billingDaysPerMonth;

  const elasticMonthlyComputeCostInr = roundCurrency(
    elasticMonthlyInstanceHours * profile.hourlyRateInr
  );
  const fixedMonthlyComputeCostInr = roundCurrency(
    fixedMonthlyInstanceHours * profile.hourlyRateInr
  );

  const elasticTotalInfraCost = roundCurrency(
    elasticMonthlyComputeCostInr +
      sharedCharges.storageCost +
      sharedCharges.dataTransferCost
  );
  const fixedTotalInfraCost = roundCurrency(
    fixedMonthlyComputeCostInr +
      sharedCharges.storageCost +
      sharedCharges.dataTransferCost
  );

  const elasticAvgUtilPct =
    elasticEffectiveCapSum > 0
      ? roundPct((elasticServedDemandSum / elasticEffectiveCapSum) * 100)
      : 0;
  const fixedAvgUtilPct =
    fixedEffectiveCapSum > 0
      ? roundPct((fixedServedDemandSum / fixedEffectiveCapSum) * 100)
      : 0;

  const elasticSummary: StrategySummary = {
    strategy: "elastic",
    label: "Elastic Provisioning",
    dailyInstanceHours: elasticDailyInstanceHours,
    monthlyInstanceHours: elasticMonthlyInstanceHours,
    peakRunningInstances: elasticPeakRunning,
    minRunningInstances:
      elasticMinRunning === Number.POSITIVE_INFINITY
        ? minInstances
        : elasticMinRunning,
    monthlyComputeCostInr: elasticMonthlyComputeCostInr,
    storageCostInr: sharedCharges.storageCost,
    dataTransferCostInr: sharedCharges.dataTransferCost,
    totalInfrastructureCostInr: elasticTotalInfraCost,
    averageUtilisationPct: elasticAvgUtilPct,
    wastedCapacityPct: roundPct(100 - elasticAvgUtilPct),
    slaBreachHours: slaBreachHoursList.length,
    totalUnmetCapacityRps: roundCurrency(elasticTotalUnmetRps),
  };

  const fixedSummary: StrategySummary = {
    strategy: "fixed",
    label: "Fixed Peak Provisioning",
    dailyInstanceHours: fixedDailyInstanceHours,
    monthlyInstanceHours: fixedMonthlyInstanceHours,
    peakRunningInstances: fixedInstances,
    minRunningInstances: fixedInstances,
    monthlyComputeCostInr: fixedMonthlyComputeCostInr,
    storageCostInr: sharedCharges.storageCost,
    dataTransferCostInr: sharedCharges.dataTransferCost,
    totalInfrastructureCostInr: fixedTotalInfraCost,
    averageUtilisationPct: fixedAvgUtilPct,
    wastedCapacityPct: roundPct(100 - fixedAvgUtilPct),
    slaBreachHours: fixedSlaBreachHours,
    totalUnmetCapacityRps: roundCurrency(fixedTotalUnmetRps),
  };

  // Savings can legitimately be 0 (flat traffic) or slightly negative on rare overshoot
  const monthlyComputeSavingsInr =
    Math.round(
      (fixedMonthlyComputeCostInr - elasticMonthlyComputeCostInr + Number.EPSILON) *
        100
    ) / 100;
  const computeSavingsPct =
    fixedMonthlyComputeCostInr > 0
      ? Math.round(
          (monthlyComputeSavingsInr / fixedMonthlyComputeCostInr) * 1000
        ) / 10
      : 0;

  const monthlyTotalInfraSavingsInr =
    Math.round(
      (fixedTotalInfraCost - elasticTotalInfraCost + Number.EPSILON) * 100
    ) / 100;
  const totalInfraSavingsPct =
    fixedTotalInfraCost > 0
      ? Math.round((monthlyTotalInfraSavingsInr / fixedTotalInfraCost) * 1000) /
        10
      : 0;

  return {
    ok: true,
    projectName: options.projectName.trim() || "Untitled Workload",
    computeProfile: profile,
    parametersUsed: {
      billingDaysPerMonth,
      monthlyHours,
      targetUtilisation,
      minInstances,
      scaleUpDelayHours,
    },
    sharedCharges,
    hourlyRows,
    slaBreachHoursList,
    fixedSummary,
    elasticSummary,
    savings: {
      monthlyComputeSavingsInr,
      computeSavingsPct,
      monthlyTotalInfraSavingsInr,
      totalInfraSavingsPct,
    },
    assumptions: [
      `Monthly cost repeats the 24-hour simulation cycle across ${billingDaysPerMonth} days (${monthlyHours} total hours) at ${profile.name} rate (₹${profile.hourlyRateInr}/instance/hour).`,
      `Target utilisation is ${Math.round(targetUtilisation * 100)}%, so each ${profile.name} provides ${profile.effectiveCapacityRps} effective req/s (out of ${profile.rawCapacityRps} raw req/s).`,
      `Scale-up delay is ${scaleUpDelayHours} hour: newly requested instances only serve traffic in the next hour, and no future traffic values are inspected.`,
      "An SLA breach occurs in any hour where demand exceeds available effective capacity (70% target ceiling).",
      "Storage (₹2/GB/mo) and egress (₹5/GB) remain identical for both strategies, so savings come strictly from compute hours.",
    ],
  };
}
