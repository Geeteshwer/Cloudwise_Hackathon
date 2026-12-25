import type {
  DecisionRuleDoc,
  DeploymentModelId,
  DeploymentModelMetadata,
  ServiceModelId,
  ServiceModelMetadata,
} from "@/types/recommendation";
import type { WorkloadInput } from "@/types/workload";

/**
 * Single source of truth for CloudWise service & deployment model knowledge,
 * ordered decision rules, and illustrative worked examples.
 *
 * Both the recommendation engine and the /how-we-decide documentation page
 * import from this file so documentation never drifts from real behaviour.
 */

export const SERVICE_MODEL_CATALOG: Record<ServiceModelId, ServiceModelMetadata> = {
  IaaS: {
    id: "IaaS",
    fullName: "Infrastructure as a Service",
    tagline: "Rent raw virtual machines, storage, and networking with full OS control.",
    userManages: "Operating system, patching, runtime, middleware, data, and application code.",
    providerManages: "Physical servers, hypervisor, datacenter networking, and power/cooling.",
    abesRateCardLink: "IaaS Small (₹4/hr), Medium (₹8/hr), Large (₹16/hr), or Reserved (-40%)",
    advantages: [
      "Full root/OS-level access for custom packages, drivers, and kernel tuning.",
      "High flexibility to run legacy software, specialised databases, or custom containers.",
      "Reserved pricing option lowers predictable baseline compute costs (compared in Phase 4).",
    ],
    tradeoffs: [
      "Highest operational burden: your team owns OS updates, security hardening, and backups.",
      "Slower to launch than managed platforms because servers must be configured manually.",
      "Greater risk of idle over-provisioning if auto-scaling policies are poorly tuned.",
    ],
    bestFor: [
      "Workloads needing custom OS libraries, kernel flags, or root SSH administration.",
      "Lift-and-shift migrations of legacy software.",
      "High-control backends with specialised performance tuning.",
    ],
  },
  PaaS: {
    id: "PaaS",
    fullName: "Platform as a Service",
    tagline: "Deploy your custom application code directly onto a managed runtime.",
    userManages: "Application code, business logic, and application data/schema.",
    providerManages: "Servers, operating system, security patching, runtime updates, and scaling plumbing.",
    abesRateCardLink: "PaaS Instance (₹6/hr, 150 req/s capacity)",
    advantages: [
      "Faster developer velocity — focus on features instead of patching Linux servers.",
      "Built-in deployment workflows, health checks, and straightforward horizontal scaling.",
      "Lower sysadmin effort makes it ideal for small startup and student engineering teams.",
    ],
    tradeoffs: [
      "No root OS access or custom kernel modifications.",
      "Mild vendor coupling if you rely heavily on platform-specific services.",
      "Fixed runtime boundaries may not fit unusual low-level system software.",
    ],
    bestFor: [
      "Custom web applications, REST APIs, and microservices written by your team.",
      "Startups that want quick iteration without a dedicated DevOps team.",
      "Workloads with changing traffic that benefit from managed scaling.",
    ],
  },
  SaaS: {
    id: "SaaS",
    fullName: "Software as a Service",
    tagline: "Use a ready-made software application over the web with minimal setup.",
    userManages: "User accounts, roles, configuration, and business data entered into the app.",
    providerManages: "Entire stack — physical hardware, OS, runtime, application code, and upgrades.",
    abesRateCardLink: "SaaS Subscription (₹150/user/month, unlimited capacity)",
    advantages: [
      "Fastest time to value — teams start using the product immediately without coding.",
      "Zero infrastructure maintenance, patching, or server troubleshooting.",
      "Predictable per-user subscription model simplifies budgeting for steady headcounts.",
    ],
    tradeoffs: [
      "Least customisation — you adapt workflows to what the vendor offers.",
      "Per-user pricing can grow expensive at very high user counts (evaluated in Phase 4).",
      "Vendor data residency and lock-in constraints must be checked before adopting.",
    ],
    bestFor: [
      "Standard business needs such as email, CRM, HR, ticketing, or turnkey ERP.",
      "Organisations that prefer configuring existing software over writing custom code.",
      "Teams without dedicated backend developers or server administrators.",
    ],
  },
};

export const DEPLOYMENT_MODEL_CATALOG: Record<
  DeploymentModelId,
  DeploymentModelMetadata
> = {
  "Public Cloud": {
    id: "Public Cloud",
    tagline: "Multi-tenant infrastructure operated by a cloud provider over the internet.",
    ownership: "Third-party cloud provider",
    isolation: "Logical isolation per account/tenant on shared physical hardware",
    advantages: [
      "No upfront hardware purchase — pay only for compute, storage, and egress used.",
      "Fast global reach and straightforward elasticity for spiky startup traffic.",
      "Minimal facilities overhead; provider handles power, cooling, and replacements.",
    ],
    tradeoffs: [
      "Data leaves campus, which may conflict with strict local residency rules.",
      "Shared physical infrastructure requires careful IAM and encryption hygiene.",
      "Variable egress charges can grow quickly for heavy outbound traffic.",
    ],
    bestFor: [
      "Consumer startups, e-commerce, food delivery, and general web applications.",
      "Teams needing quick experimentation with zero capital expenditure.",
    ],
  },
  "Private Cloud": {
    id: "Private Cloud",
    tagline: "Dedicated infrastructure operated exclusively for one organisation.",
    ownership: "Single organisation (on campus or dedicated hosted)",
    isolation: "Physically or fully dedicated environment for one institution",
    advantages: [
      "Maximum control over data residency, physical access, and network boundaries.",
      "Strongest fit for strict campus-only policies and sensitive academic records.",
      "Predictable internal governance without external multi-tenant exposure.",
    ],
    tradeoffs: [
      "Highest upfront hardware and upkeep commitment (e.g., on-premise amortisation).",
      "Fixed hardware capacity (such as 400 req/s) limits sudden burst scaling.",
      "Internal IT team bears patching, redundancy, and disaster recovery duties.",
    ],
    bestFor: [
      "Strict campus-only academic ERPs, exam records, or regulated internal data.",
      "Organisations with existing server rooms and IT operations staff.",
    ],
  },
  "Hybrid Cloud": {
    id: "Hybrid Cloud",
    tagline: "Combines on-campus private infrastructure with public cloud resources.",
    ownership: "Split — internal core plus third-party cloud provider",
    isolation: "Sensitive records stay private; public endpoints or bursts run in cloud",
    advantages: [
      "Keeps restricted records on campus while offloading burst traffic to public cloud.",
      "Smooth migration path without rewriting legacy on-campus systems overnight.",
      "Balances compliance control with elastic scalability during peak events.",
    ],
    tradeoffs: [
      "Higher architectural complexity (VPNs, identity sync, split monitoring).",
      "Cross-environment data transfer must be secured and carefully budgeted.",
      "Requires clear policies defining which data may leave the campus perimeter.",
    ],
    bestFor: [
      "Campus portals keeping student PII locally while bursting exam/result traffic.",
      "Organisations transitioning gradually from on-premise to cloud.",
    ],
  },
  "Community Cloud": {
    id: "Community Cloud",
    tagline: "Shared infrastructure built for organisations with common compliance goals.",
    ownership: "Consortium of member organisations or a specialised shared operator",
    isolation: "Dedicated to vetted member organisations only (not open public)",
    advantages: [
      "Shares capital and operations costs across partner institutions.",
      "Tailored security, audit, and compliance policies fit the shared sector.",
      "Better data governance than open public cloud without bearing solo private cost.",
    ],
    tradeoffs: [
      "Requires multi-organisation governance agreements and SLAs.",
      "Less elastic and fewer off-the-shelf services than major public clouds.",
      "Changes often need consortium sign-off, slowing rapid unilateral changes.",
    ],
    bestFor: [
      "University consortia, affiliated colleges, healthcare networks, or partner banks.",
      "Shared research or compliance-regulated systems across peer organisations.",
    ],
  },
};

/**
 * Service model decision rules in strict priority order (lowest number wins).
 */
export const SERVICE_DECISION_RULES: readonly DecisionRuleDoc[] = [
  {
    id: "S1",
    priority: 1,
    targetModel: "IaaS",
    conditionSummary:
      'OS-level control required = Yes OR Software approach = "Require direct infrastructure / OS control"',
    rationale:
      "Hard technical requirement: neither SaaS nor PaaS gives root OS access, custom kernel modules, or direct VM management. Therefore IaaS takes highest precedence even if another field conflicts.",
  },
  {
    id: "S2",
    priority: 2,
    targetModel: "SaaS",
    conditionSummary:
      'No OS-level control required AND Software approach = "Use an existing complete software product"',
    rationale:
      "When a team only needs a ready-made application and has no need for custom server control, SaaS avoids unnecessary engineering and maintenance overhead.",
  },
  {
    id: "S3",
    priority: 3,
    targetModel: "PaaS",
    conditionSummary:
      'No OS-level control required AND Software approach = "Deploy a custom application"',
    rationale:
      "For teams deploying their own code without low-level OS requirements, PaaS delivers the best balance between control and low operational effort.",
  },
];

/**
 * Deployment model decision rules in strict priority order (lowest number wins).
 */
export const DEPLOYMENT_DECISION_RULES: readonly DecisionRuleDoc[] = [
  {
    id: "D1",
    priority: 1,
    targetModel: "Hybrid Cloud",
    conditionSummary:
      "Data must stay on campus = Yes AND Uses public cloud resources = Yes",
    rationale:
      "Because the workload simultaneously requires campus residency and external public cloud capabilities (such as bursting or public CDN/APIs), only Hybrid Cloud bridges both boundaries.",
  },
  {
    id: "D2",
    priority: 2,
    targetModel: "Private Cloud",
    conditionSummary:
      "Data must stay on campus = Yes AND Uses public cloud resources = No",
    rationale:
      "Strict campus-only residency forbids placing workloads on external shared infrastructure, so Private Cloud takes precedence over Community or Public Cloud.",
  },
  {
    id: "D3",
    priority: 3,
    targetModel: "Community Cloud",
    conditionSummary:
      "Data must stay on campus = No AND Shared by organisations with common requirements = Yes",
    rationale:
      "When peer organisations pool security and compliance requirements without a single-campus lock, Community Cloud balances shared governance and cost efficiency.",
  },
  {
    id: "D4",
    priority: 4,
    targetModel: "Public Cloud",
    conditionSummary:
      "Data must stay on campus = No AND Shared by organisations with common requirements = No",
    rationale:
      "Without strict residency or multi-org sharing mandates, Public Cloud is the default choice for startups due to zero upfront hardware cost and elastic scaling.",
  },
];

export interface WorkedExampleScenario {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
  readonly input: WorkloadInput;
}

const flatCurve = (base: number): number[] =>
  Array.from({ length: 24 }, (_, hour) => (hour >= 9 && hour <= 18 ? base * 2 : base));

/**
 * Illustrative scenarios evaluated live by the recommendation engine on /how-we-decide.
 * Covers all 3 service models, all 4 deployment models, and a conflict example.
 */
export const WORKED_EXAMPLES: readonly WorkedExampleScenario[] = [
  {
    id: "example-iaas-public",
    label: "Custom Real-Time API (Startup)",
    summary: "Needs custom Linux kernel tuning and runs globally with no campus restriction.",
    input: {
      projectName: "FleetTrack Logistics API",
      users: 6000,
      avgRps: 150,
      peakRps: 300,
      storageGb: 300,
      dataTransferGb: 500,
      requiresOsControl: true,
      mustStayOnCampus: false,
      applicationApproach: "infrastructure-control",
      usesPublicCloudResources: true,
      sharedByCommonOrgGroup: false,
      workloadType: "api-backend",
      templateId: "custom",
      hourlyTraffic: flatCurve(150),
    },
  },
  {
    id: "example-paas-hybrid",
    label: "Exam Result & Student Portal",
    summary: "Custom web app keeping grades on campus while bursting result traffic to public cloud.",
    input: {
      projectName: "ScholarHub Portal",
      users: 2500,
      avgRps: 70,
      peakRps: 140,
      storageGb: 200,
      dataTransferGb: 180,
      requiresOsControl: false,
      mustStayOnCampus: true,
      applicationApproach: "custom-app",
      usesPublicCloudResources: true,
      sharedByCommonOrgGroup: false,
      workloadType: "student-portal",
      templateId: "student-portal",
      hourlyTraffic: flatCurve(70),
    },
  },
  {
    id: "example-saas-private-conflict",
    label: "Ready-Made College ERP (Campus Only)",
    summary: "Shows how the engine flags a tension between commercial SaaS and strict Private Cloud.",
    input: {
      projectName: "Campus Finance & Attendance",
      users: 3200,
      avgRps: 80,
      peakRps: 160,
      storageGb: 400,
      dataTransferGb: 250,
      requiresOsControl: false,
      mustStayOnCampus: true,
      applicationApproach: "existing-software",
      usesPublicCloudResources: false,
      sharedByCommonOrgGroup: false,
      workloadType: "campus-erp",
      templateId: "college-erp",
      hourlyTraffic: flatCurve(80),
    },
  },
  {
    id: "example-paas-community",
    label: "Shared University Research Hub",
    summary: "Multiple affiliated colleges share one custom platform under common audit rules.",
    input: {
      projectName: "AKTU Research Exchange",
      users: 4500,
      avgRps: 90,
      peakRps: 180,
      storageGb: 600,
      dataTransferGb: 350,
      requiresOsControl: false,
      mustStayOnCampus: false,
      applicationApproach: "custom-app",
      usesPublicCloudResources: false,
      sharedByCommonOrgGroup: true,
      workloadType: "web-app",
      templateId: "custom",
      hourlyTraffic: flatCurve(90),
    },
  },
];
