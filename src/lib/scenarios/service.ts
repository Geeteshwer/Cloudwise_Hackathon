import { count, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { scenarios, workloads } from "@/db/schema";
import { generateCloudRecommendation } from "@/lib/recommendation/recommendation-engine";
import { calculateMonthlyCosts } from "@/lib/cost/cost-engine";
import { runScalingSimulation } from "@/lib/scaling/scaling-engine";
import type { ScenarioDetail, ScenarioListItem } from "@/types/scenario";
import type { ScalingComputeProfileId } from "@/types/scaling";
import type {
  ApplicationApproach,
  WorkloadInput,
  WorkloadTemplateId,
  WorkloadType,
} from "@/types/workload";

export interface CreateScenarioInput {
  readonly title: string;
  readonly description: string | null;
  readonly workload: WorkloadInput;
  readonly computeProfileId?: ScalingComputeProfileId;
}

export class ScenarioEngineError extends Error {
  readonly details: readonly string[];

  constructor(message: string, details: readonly string[]) {
    super(message);
    this.name = "ScenarioEngineError";
    this.details = details;
  }
}

/**
 * Persists a complete scenario in Neon PostgreSQL.
 *
 * SECURITY / INTEGRITY NOTE:
 * Even if the client sends Phase 3–5 results, the server always recomputes
 * recommendation, costComparison, and scalingSimulation using the official
 * Phase 3–5 engines so tampered or stale totals can never be saved.
 */
export async function createScenarioRecord(
  input: CreateScenarioInput
): Promise<{
  id: string;
  createdAt: Date;
}> {
  const recommendation = generateCloudRecommendation(input.workload);
  if (!recommendation.ok) {
    throw new ScenarioEngineError(
      "Recommendation engine rejected the workload input.",
      recommendation.errors
    );
  }

  const costComparison = calculateMonthlyCosts(input.workload);
  if (!costComparison.ok) {
    throw new ScenarioEngineError(
      "Cost engine rejected the workload input.",
      costComparison.errors
    );
  }

  const scalingSimulation = runScalingSimulation({
    projectName: input.workload.projectName,
    hourlyTraffic: input.workload.hourlyTraffic,
    storageGb: input.workload.storageGb,
    dataTransferGb: input.workload.dataTransferGb,
    profileId: input.computeProfileId,
  });
  if (!scalingSimulation.ok) {
    throw new ScenarioEngineError(
      "Scaling simulation engine rejected the workload input.",
      scalingSimulation.errors
    );
  }

  const db = getDb();

  // Insert workload first, then scenario linked by foreign key.
  // If scenario insertion fails, clean up the newly inserted workload row
  // (neon-http is stateless HTTP per statement without interactive transactions).
  const [insertedWorkload] = await db
    .insert(workloads)
    .values({
      projectName: input.workload.projectName,
      workloadType: input.workload.workloadType,
      templateId: input.workload.templateId,
      users: input.workload.users,
      averageRps: input.workload.avgRps,
      peakRps: input.workload.peakRps,
      storageGb: input.workload.storageGb,
      monthlyEgressGb: input.workload.dataTransferGb,
      operatingSystemControl: input.workload.requiresOsControl,
      campusResidency: input.workload.mustStayOnCampus,
      applicationApproach: input.workload.applicationApproach,
      usesPublicCloudResources: input.workload.usesPublicCloudResources,
      sharedByCommonOrgGroup: input.workload.sharedByCommonOrgGroup,
      hourlyTraffic: input.workload.hourlyTraffic,
    })
    .returning({ id: workloads.id });

  try {
    const [insertedScenario] = await db
      .insert(scenarios)
      .values({
        title: input.title,
        description: input.description,
        workloadId: insertedWorkload.id,
        recommendation,
        costComparison,
        scalingSimulation,
        computeProfileId: scalingSimulation.computeProfile.id,
      })
      .returning({
        id: scenarios.id,
        createdAt: scenarios.createdAt,
      });

    return insertedScenario;
  } catch (err) {
    await db
      .delete(workloads)
      .where(eq(workloads.id, insertedWorkload.id))
      .catch(() => undefined);
    throw err;
  }
}

/**
 * Lists saved scenarios with pagination using targeted JSON field extraction
 * so full 24-hour simulation blobs are not transferred over the wire for list views.
 */
export async function listScenarioRecords(options: {
  limit: number;
  offset: number;
}): Promise<{
  items: ScenarioListItem[];
  total: number;
}> {
  const db = getDb();

  const [totalRow] = await db.select({ value: count() }).from(scenarios);
  const total = Number(totalRow?.value ?? 0);

  const rows = await db
    .select({
      id: scenarios.id,
      title: scenarios.title,
      description: scenarios.description,
      workloadId: scenarios.workloadId,
      computeProfileId: scenarios.computeProfileId,
      createdAt: scenarios.createdAt,
      updatedAt: scenarios.updatedAt,
      projectName: workloads.projectName,
      workloadType: workloads.workloadType,
      users: workloads.users,
      peakRps: workloads.peakRps,
      serviceModel: sql<string>`${scenarios.recommendation}->'serviceModel'->>'model'`,
      deploymentModel: sql<string>`${scenarios.recommendation}->'deploymentModel'->>'model'`,
      cheapestOptionLabel: sql<string>`${scenarios.costComparison}->'cheapestOption'->>'shortLabel'`,
      cheapestMonthlyCostInr: sql<number>`(${scenarios.costComparison}->'cheapestOption'->>'totalMonthlyCost')::double precision`,
      elasticMonthlyComputeCostInr: sql<number>`(${scenarios.scalingSimulation}->'elasticSummary'->>'monthlyComputeCostInr')::double precision`,
      slaBreachHours: sql<number>`(${scenarios.scalingSimulation}->'elasticSummary'->>'slaBreachHours')::integer`,
    })
    .from(scenarios)
    .innerJoin(workloads, eq(scenarios.workloadId, workloads.id))
    .orderBy(desc(scenarios.createdAt))
    .limit(options.limit)
    .offset(options.offset);

  const items: ScenarioListItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    workloadId: row.workloadId,
    projectName: row.projectName,
    workloadType: row.workloadType as WorkloadType,
    users: row.users,
    peakRps: row.peakRps,
    serviceModel: row.serviceModel ?? "Unknown",
    deploymentModel: row.deploymentModel ?? "Unknown",
    cheapestOptionLabel: row.cheapestOptionLabel ?? "Unknown",
    cheapestMonthlyCostInr: Number(row.cheapestMonthlyCostInr ?? 0),
    elasticMonthlyComputeCostInr: Number(row.elasticMonthlyComputeCostInr ?? 0),
    slaBreachHours: Number(row.slaBreachHours ?? 0),
    computeProfileId: row.computeProfileId as ScalingComputeProfileId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  return { items, total };
}

/**
 * Fetches one complete saved scenario directly from Neon PostgreSQL.
 * Returns null if no matching row exists.
 */
export async function getScenarioDetailById(
  id: string
): Promise<ScenarioDetail | null> {
  const db = getDb();

  const rows = await db
    .select({
      scenario: scenarios,
      workload: workloads,
    })
    .from(scenarios)
    .innerJoin(workloads, eq(scenarios.workloadId, workloads.id))
    .where(eq(scenarios.id, id))
    .limit(1);

  if (rows.length === 0) {
    return null;
  }

  return mapJoinedRowToScenarioDetail(rows[0].scenario, rows[0].workload);
}

/**
 * Fetches multiple saved scenarios in a single parameterized SQL query using
 * IN (...) rather than N round trips. Preserves caller order and returns null
 * for any missing ID.
 */
export async function getScenarioDetailsByIds(
  ids: readonly string[]
): Promise<Array<{ id: string; detail: ScenarioDetail | null }>> {
  if (ids.length === 0) return [];
  const db = getDb();

  const rows = await db
    .select({
      scenario: scenarios,
      workload: workloads,
    })
    .from(scenarios)
    .innerJoin(workloads, eq(scenarios.workloadId, workloads.id))
    .where(inArray(scenarios.id, [...ids]));

  const byId = new Map<string, ScenarioDetail>();
  for (const row of rows) {
    byId.set(
      row.scenario.id.toLowerCase(),
      mapJoinedRowToScenarioDetail(row.scenario, row.workload)
    );
  }

  return ids.map((id) => ({
    id,
    detail: byId.get(id.toLowerCase()) ?? null,
  }));
}

function mapJoinedRowToScenarioDetail(
  scenario: typeof scenarios.$inferSelect,
  workload: typeof workloads.$inferSelect
): ScenarioDetail {
  const reconstructedWorkload: WorkloadInput = {
    projectName: workload.projectName,
    users: workload.users,
    avgRps: workload.averageRps,
    peakRps: workload.peakRps,
    storageGb: workload.storageGb,
    dataTransferGb: workload.monthlyEgressGb,
    requiresOsControl: workload.operatingSystemControl,
    mustStayOnCampus: workload.campusResidency,
    applicationApproach: workload.applicationApproach as ApplicationApproach,
    usesPublicCloudResources: workload.usesPublicCloudResources,
    sharedByCommonOrgGroup: workload.sharedByCommonOrgGroup,
    workloadType: workload.workloadType as WorkloadType,
    templateId: workload.templateId as WorkloadTemplateId,
    hourlyTraffic: Array.isArray(workload.hourlyTraffic)
      ? workload.hourlyTraffic
      : [],
  };

  return {
    id: scenario.id,
    title: scenario.title,
    description: scenario.description,
    workloadId: scenario.workloadId,
    workload: reconstructedWorkload,
    recommendation: scenario.recommendation,
    costComparison: scenario.costComparison,
    scalingSimulation: scenario.scalingSimulation,
    computeProfileId: scenario.computeProfileId as ScalingComputeProfileId,
    createdAt: scenario.createdAt.toISOString(),
    updatedAt: scenario.updatedAt.toISOString(),
  };
}

/**
 * Deletes a scenario and cleans up its linked workload record if no other
 * scenario references it. Returns false when the scenario ID does not exist.
 */
export async function deleteScenarioRecordById(id: string): Promise<boolean> {
  const db = getDb();

  const [deleted] = await db
    .delete(scenarios)
    .where(eq(scenarios.id, id))
    .returning({
      id: scenarios.id,
      workloadId: scenarios.workloadId,
    });

  if (!deleted) {
    return false;
  }

  const [remaining] = await db
    .select({ value: count() })
    .from(scenarios)
    .where(eq(scenarios.workloadId, deleted.workloadId));

  if (Number(remaining?.value ?? 0) === 0) {
    await db.delete(workloads).where(eq(workloads.id, deleted.workloadId));
  }

  return true;
}
