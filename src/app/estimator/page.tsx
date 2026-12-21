import { UpcomingPhaseCard } from "@/components/UpcomingPhaseCard";

export default function EstimatorPage() {
  return (
    <UpcomingPhaseCard
      phase={2}
      title="Workload Estimator"
      description="Enter your startup workload parameters or pick a predefined template to generate recommendations, costs, and scaling simulations."
      deliverables={[
        "Startup workload form (users, avg/peak req/s, storage, egress, OS control, on-campus data).",
        "Predefined templates: College ERP, Food Delivery, E-commerce, Student Portal, and Custom.",
        "24-hour traffic curve editor with input validation and helpful error messages.",
      ]}
    />
  );
}
