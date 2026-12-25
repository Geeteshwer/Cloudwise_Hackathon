import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { CostComparisonSuccess } from "@/types/cost";
import type { RecommendationSuccess } from "@/types/recommendation";
import type { ScalingSimulationSuccess } from "@/types/scaling";

/**
 * Stores validated CloudWise workload inputs so saved scenarios can always
 * be reproduced or re-evaluated independently of browser sessionStorage.
 */
export const workloads = pgTable(
  "workloads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectName: text("project_name").notNull(),
    workloadType: text("workload_type").notNull(),
    templateId: text("template_id").notNull().default("custom"),
    users: integer("users").notNull(),
    averageRps: doublePrecision("average_rps").notNull(),
    peakRps: doublePrecision("peak_rps").notNull(),
    storageGb: doublePrecision("storage_gb").notNull(),
    monthlyEgressGb: doublePrecision("monthly_egress_gb").notNull(),
    operatingSystemControl: boolean("operating_system_control").notNull(),
    campusResidency: boolean("campus_residency").notNull(),
    applicationApproach: text("application_approach").notNull(),
    usesPublicCloudResources: boolean("uses_public_cloud_resources").notNull(),
    sharedByCommonOrgGroup: boolean("shared_by_common_org_group").notNull(),
    hourlyTraffic: jsonb("hourly_traffic").$type<number[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("workloads_created_at_idx").on(table.createdAt),
    index("workloads_type_idx").on(table.workloadType),
  ]
);

/**
 * Stores saved CloudWise scenarios linked to their originating workload record.
 * Contains the full Phase 3–5 calculation snapshots so /scenario/[id] loads
 * reliably without browser state.
 */
export const scenarios = pgTable(
  "scenarios",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    workloadId: uuid("workload_id")
      .notNull()
      .references(() => workloads.id, { onDelete: "cascade" }),
    recommendation: jsonb("recommendation")
      .$type<RecommendationSuccess>()
      .notNull(),
    costComparison: jsonb("cost_comparison")
      .$type<CostComparisonSuccess>()
      .notNull(),
    scalingSimulation: jsonb("scaling_simulation")
      .$type<ScalingSimulationSuccess>()
      .notNull(),
    computeProfileId: text("compute_profile_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("scenarios_created_at_idx").on(table.createdAt),
    index("scenarios_workload_id_idx").on(table.workloadId),
  ]
);

export type WorkloadRow = typeof workloads.$inferSelect;
export type NewWorkloadRow = typeof workloads.$inferInsert;
export type ScenarioRow = typeof scenarios.$inferSelect;
export type NewScenarioRow = typeof scenarios.$inferInsert;
