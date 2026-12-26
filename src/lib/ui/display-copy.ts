/**
 * Sanitizes internal engine note strings strictly for user-facing SaaS UI display.
 * Does NOT alter any underlying calculation, pricing rule, API response, or config file.
 */
export function formatDisplayNote(raw: string): string {
  return raw
    .replaceAll("the fictional official ABES rate card (src/config/rate-card.ts)", "the centralized simulation rate card")
    .replaceAll("official ABES rate card", "simulation rate card")
    .replaceAll("ABES rate card", "simulation rate card")
    .replaceAll("ABES formula", "baseline sizing formula")
    .replaceAll("ABES IaaS tiers", "IaaS VM tiers")
    .replaceAll("Phase 4 uses fixed peak provisioning", "Cost totals use fixed peak provisioning")
    .replaceAll("Hourly elastic scaling and SLA breach analysis arrive in Phase 5.", "Use the Scaling Simulator for 24-hour elastic scaling and SLA analysis.")
    .replaceAll("24-hour elastic scaling is added in Phase 5", "use the Scaling Simulator for 24-hour elastic scaling")
    .replaceAll("elastic scaling is simulated in Phase 5", "use the Scaling Simulator for elastic scaling")
    .replaceAll("mixed Reserved + On-Demand planning arrives in Phase 8", "evaluate peak workloads in the Scaling Simulator")
    .replaceAll("Pricing in Phase 4 scales linearly", "SaaS pricing scales linearly")
    .replaceAll("(compared in Phase 4)", "(compared in Cost Analysis)")
    .replaceAll("(evaluated in Phase 4)", "(evaluated in Cost Analysis)")
    .replaceAll("academic comparison assumption", "standard comparison assumption")
    .replaceAll("academic comparison model", "baseline comparison model")
    .replaceAll("low-traffic student projects", "low-traffic applications")
    .replaceAll("small startup and student engineering teams", "lean product engineering teams");
}

/**
 * Returns true if a note string is an internal academic-mapping placeholder
 * that should be omitted from user-facing SaaS views.
 */
export function isInternalVariantNote(raw: string): boolean {
  return raw.toLowerCase().includes("roll-number personal variant") || raw.toLowerCase().includes("suffix 64");
}
