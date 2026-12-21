import { UpcomingPhaseCard } from "@/components/UpcomingPhaseCard";

export default function ScalingPage() {
  return (
    <UpcomingPhaseCard
      phase={5}
      title="Elastic Scaling Simulator"
      description="Simulate 24-hour demand with realistic scale-up lag to measure waste, savings, and SLA risk."
      deliverables={[
        "Hourly required vs available instances with minimum 1 instance and 1-hour scale-up delay.",
        "Over-provisioning waste % and monthly money saved vs fixed peak provisioning.",
        "Three Recharts visualizations plus a full table of SLA breach hours.",
      ]}
    />
  );
}
