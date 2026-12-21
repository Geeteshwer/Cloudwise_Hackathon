import { UpcomingPhaseCard } from "@/components/UpcomingPhaseCard";

export default function ScenariosPage() {
  return (
    <UpcomingPhaseCard
      phase={6}
      title="Saved Scenarios"
      description="Persist workload inputs and calculated outputs in Neon PostgreSQL and share scenarios by URL."
      deliverables={[
        "Neon PostgreSQL database with Drizzle ORM schema and REST APIs.",
        "Save and list scenarios with loading, empty, and error states.",
        "Unique shareable /scenario/[id] detail pages backed by the database.",
      ]}
    />
  );
}
