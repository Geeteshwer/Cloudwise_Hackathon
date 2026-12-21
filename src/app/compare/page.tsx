import { UpcomingPhaseCard } from "@/components/UpcomingPhaseCard";

export default function ComparePage() {
  return (
    <UpcomingPhaseCard
      phase={7}
      title="Compare Scenarios"
      description="Select any two saved scenarios from Neon PostgreSQL and compare them side by side."
      deliverables={[
        "Side-by-side comparison of service/deployment recommendations.",
        "Monthly cost deltas across all five infrastructure models.",
        "SLA breach count, waste %, and elastic scaling savings comparison.",
      ]}
    />
  );
}
