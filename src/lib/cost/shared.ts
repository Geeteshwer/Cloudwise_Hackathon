import {
  getEffectiveCapacityRps,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/rate-card";
import type { SharedCharges } from "@/types/cost";
import type { WorkloadInput } from "@/types/workload";

/**
 * Rounds currency values to 2 decimal places while rejecting NaN/Infinity.
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid non-finite or negative currency value: ${String(value)}`);
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates required instance count using the official ABES sizing formula:
 *   max(1, ceil(peakRps / (instanceCapacity × targetUtilisation)))
 *
 * Always reads targetUtilisation (0.70) and minInstances (1) from rate-card.ts.
 */
export function calculateRequiredInstances(
  peakRps: number,
  rawCapacityRps: number
): number {
  const effectiveCapacity = getEffectiveCapacityRps(rawCapacityRps);
  if (
    !Number.isFinite(peakRps) ||
    peakRps < 0 ||
    !Number.isFinite(effectiveCapacity) ||
    effectiveCapacity <= 0
  ) {
    throw new Error("Invalid peakRps or instance capacity for sizing calculation.");
  }
  const computed = Math.ceil(peakRps / effectiveCapacity);
  return Math.max(SYSTEM_PARAMETERS.minInstances, computed);
}

/**
 * Calculates shared monthly storage and outbound data transfer charges
 * using the official ABES rate card.
 */
export function calculateSharedCharges(
  storageGb: number,
  dataTransferGb: number
): SharedCharges {
  const storageRatePerGbInr = RATE_CARD.storage.monthlyPerGbInr;
  const dataTransferRatePerGbInr = RATE_CARD.dataTransferOut.perGbInr;

  return {
    storageGb,
    storageRatePerGbInr,
    storageCost: roundCurrency(storageGb * storageRatePerGbInr),
    dataTransferGb,
    dataTransferRatePerGbInr,
    dataTransferCost: roundCurrency(dataTransferGb * dataTransferRatePerGbInr),
  };
}

/**
 * Validates numeric fields needed by the cost calculator.
 * Protects server endpoints and direct unit tests against NaN, Infinity, or negatives.
 */
export function collectCostInputErrors(input: unknown): string[] {
  if (!input || typeof input !== "object") {
    return ["Workload input is missing or not an object."];
  }

  const candidate = input as Partial<WorkloadInput>;
  const errors: string[] = [];

  if (
    typeof candidate.users !== "number" ||
    !Number.isFinite(candidate.users) ||
    candidate.users <= 0 ||
    !Number.isInteger(candidate.users)
  ) {
    errors.push("users must be a positive whole number.");
  }

  if (
    typeof candidate.peakRps !== "number" ||
    !Number.isFinite(candidate.peakRps) ||
    candidate.peakRps < 0
  ) {
    errors.push("peakRps must be a finite number >= 0.");
  }

  if (
    typeof candidate.storageGb !== "number" ||
    !Number.isFinite(candidate.storageGb) ||
    candidate.storageGb < 0
  ) {
    errors.push("storageGb must be a finite number >= 0.");
  }

  if (
    typeof candidate.dataTransferGb !== "number" ||
    !Number.isFinite(candidate.dataTransferGb) ||
    candidate.dataTransferGb < 0
  ) {
    errors.push("dataTransferGb must be a finite number >= 0.");
  }

  return errors;
}
