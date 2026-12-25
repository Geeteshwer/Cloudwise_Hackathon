CREATE TABLE "scenarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"workload_id" uuid NOT NULL,
	"recommendation" jsonb NOT NULL,
	"cost_comparison" jsonb NOT NULL,
	"scaling_simulation" jsonb NOT NULL,
	"compute_profile_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workloads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_name" text NOT NULL,
	"workload_type" text NOT NULL,
	"template_id" text DEFAULT 'custom' NOT NULL,
	"users" integer NOT NULL,
	"average_rps" double precision NOT NULL,
	"peak_rps" double precision NOT NULL,
	"storage_gb" double precision NOT NULL,
	"monthly_egress_gb" double precision NOT NULL,
	"operating_system_control" boolean NOT NULL,
	"campus_residency" boolean NOT NULL,
	"application_approach" text NOT NULL,
	"uses_public_cloud_resources" boolean NOT NULL,
	"shared_by_common_org_group" boolean NOT NULL,
	"hourly_traffic" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scenarios" ADD CONSTRAINT "scenarios_workload_id_workloads_id_fk" FOREIGN KEY ("workload_id") REFERENCES "public"."workloads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "scenarios_created_at_idx" ON "scenarios" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "scenarios_workload_id_idx" ON "scenarios" USING btree ("workload_id");--> statement-breakpoint
CREATE INDEX "workloads_created_at_idx" ON "workloads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "workloads_type_idx" ON "workloads" USING btree ("workload_type");