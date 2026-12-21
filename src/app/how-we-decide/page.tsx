import { UpcomingPhaseCard } from "@/components/UpcomingPhaseCard";

export default function HowWeDecidePage() {
  return (
    <UpcomingPhaseCard
      phase={3}
      title="How We Decide"
      description="Transparent documentation of every rule used by the CloudWise recommendation engine."
      deliverables={[
        "Decision rules for IaaS, PaaS, and SaaS service models.",
        "Decision rules for Public, Private, Hybrid, and Community deployment models.",
        "Live traceability explaining why each recommendation matches a workload.",
      ]}
    />
  );
}
