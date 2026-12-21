import { UpcomingPhaseCard } from "@/components/UpcomingPhaseCard";

export default function CostsPage() {
  return (
    <UpcomingPhaseCard
      phase={4}
      title="Monthly Cost Comparison"
      description="Side-by-side breakdown across all five infrastructure models using the official ABES rate card."
      deliverables={[
        "On-demand IaaS, Reserved IaaS (40% off), PaaS, SaaS, and On-premise totals.",
        "Separate compute, storage (₹2/GB/mo), and egress (₹5/GB) line items.",
        "POST /api/estimate backend endpoint and interactive Recharts bar comparison.",
      ]}
    />
  );
}
