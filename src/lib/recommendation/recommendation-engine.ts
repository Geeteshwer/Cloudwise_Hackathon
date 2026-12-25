import type {
  AlternativeEvaluation,
  DeploymentModelId,
  DeploymentModelRecommendation,
  RecommendationConflict,
  RecommendationResult,
  ServiceModelId,
  ServiceModelRecommendation,
} from "@/types/recommendation";
import type { WorkloadInput } from "@/types/workload";
import {
  DEPLOYMENT_MODEL_CATALOG,
  SERVICE_MODEL_CATALOG,
} from "@/lib/recommendation/rules";

const VALID_APPROACHES = new Set([
  "existing-software",
  "custom-app",
  "infrastructure-control",
]);

/**
 * Validates that a WorkloadInput passed directly to the recommendation engine
 * contains the required fields and sensible numeric values.
 *
 * This protects server callers (and unit tests) even when they bypass the UI form.
 */
function collectEngineInputErrors(input: unknown): string[] {
  if (!input || typeof input !== "object") {
    return ["Workload input is missing or not a valid object."];
  }

  const candidate = input as Partial<WorkloadInput>;
  const errors: string[] = [];

  if (
    typeof candidate.projectName !== "string" ||
    candidate.projectName.trim().length === 0
  ) {
    errors.push("projectName is required and must be a non-empty string.");
  }

  if (
    typeof candidate.users !== "number" ||
    !Number.isFinite(candidate.users) ||
    candidate.users <= 0 ||
    !Number.isInteger(candidate.users)
  ) {
    errors.push("users must be a positive whole number.");
  }

  if (
    typeof candidate.avgRps !== "number" ||
    !Number.isFinite(candidate.avgRps) ||
    candidate.avgRps < 0
  ) {
    errors.push("avgRps must be a finite number >= 0.");
  }

  if (
    typeof candidate.peakRps !== "number" ||
    !Number.isFinite(candidate.peakRps) ||
    candidate.peakRps < 0
  ) {
    errors.push("peakRps must be a finite number >= 0.");
  } else if (
    typeof candidate.avgRps === "number" &&
    Number.isFinite(candidate.avgRps) &&
    candidate.peakRps < candidate.avgRps
  ) {
    errors.push("peakRps must be greater than or equal to avgRps.");
  }

  if (
    typeof candidate.storageGb !== "number" ||
    !Number.isFinite(candidate.storageGb) ||
    candidate.storageGb < 0
  ) {
    errors.push("storageGb must be a finite number >= 0.");
  }

  if (
    typeof candidate.dataTransferGb !== "number" ||
    !Number.isFinite(candidate.dataTransferGb) ||
    candidate.dataTransferGb < 0
  ) {
    errors.push("dataTransferGb must be a finite number >= 0.");
  }

  if (typeof candidate.requiresOsControl !== "boolean") {
    errors.push("requiresOsControl must be a boolean (true/false).");
  }

  if (typeof candidate.mustStayOnCampus !== "boolean") {
    errors.push("mustStayOnCampus must be a boolean (true/false).");
  }

  if (
    typeof candidate.applicationApproach !== "string" ||
    !VALID_APPROACHES.has(candidate.applicationApproach)
  ) {
    errors.push(
      'applicationApproach must be "existing-software", "custom-app", or "infrastructure-control".'
    );
  }

  if (typeof candidate.usesPublicCloudResources !== "boolean") {
    errors.push("usesPublicCloudResources must be a boolean (true/false).");
  }

  if (typeof candidate.sharedByCommonOrgGroup !== "boolean") {
    errors.push("sharedByCommonOrgGroup must be a boolean (true/false).");
  }

  return errors;
}

/**
 * Deterministic rule-based Service Model selector (IaaS / PaaS / SaaS).
 *
 * Precedence order:
 *   S1 (highest): requiresOsControl === true OR applicationApproach === "infrastructure-control" -> IaaS
 *   S2:           applicationApproach === "existing-software" -> SaaS
 *   S3:           applicationApproach === "custom-app" -> PaaS
 */
export function recommendServiceModel(
  input: WorkloadInput
): ServiceModelRecommendation {
  const conflicts: RecommendationConflict[] = [];
  const assumptions: string[] = [];

  // Rule S1 — Direct OS / infrastructure control always wins
  if (
    input.requiresOsControl ||
    input.applicationApproach === "infrastructure-control"
  ) {
    const meta = SERVICE_MODEL_CATALOG.IaaS;

    if (input.applicationApproach === "existing-software") {
      conflicts.push({
        id: "service-conflict-saas-vs-os",
        severity: "warning",
        title: "Conflict: Existing software selected, but OS-level control is required",
        detail:
          "You indicated both wanting a ready-made software product and requiring direct OS-level control.",
        resolution:
          "Rule S1 (IaaS) takes precedence because commercial SaaS vendors do not expose root OS access. Consider self-hosting the software on IaaS VMs or dropping the OS control requirement to use SaaS.",
      });
    } else if (input.applicationApproach === "custom-app") {
      conflicts.push({
        id: "service-conflict-custom-os",
        severity: "info",
        title: "OS control upgrades custom app from PaaS to IaaS",
        detail:
          "Deploying a custom app normally fits PaaS, but requiring OS-level control blocks managed runtimes.",
        resolution:
          "Rule S1 (IaaS) is selected so your team retains full OS access for custom packages or kernel settings.",
      });
    } else if (!input.requiresOsControl) {
      conflicts.push({
        id: "service-conflict-approach-vs-os-flag",
        severity: "info",
        title: "Minor mismatch: Infrastructure control selected with OS flag set to No",
        detail:
          'You chose "Require direct infrastructure / OS control" while setting OS-level control required to No.',
        resolution:
          "Rule S1 (IaaS) still applies conservatively to match your software approach. If you do not need root VM access, switch to deploying a custom app for PaaS.",
      });
    }

    assumptions.push(
      "Your team has staff or skills to handle OS patching, firewall rules, and VM monitoring.",
      "Any custom software or runtime you install can run on virtual machines sized via the ABES IaaS tiers."
    );

    const alternatives: AlternativeEvaluation<ServiceModelId>[] = [
      {
        model: "PaaS",
        name: SERVICE_MODEL_CATALOG.PaaS.fullName,
        reasonNotSelected:
          "PaaS abstracts away the operating system, so it cannot satisfy direct OS-level or root infrastructure control requirements.",
      },
      {
        model: "SaaS",
        name: SERVICE_MODEL_CATALOG.SaaS.fullName,
        reasonNotSelected:
          "SaaS exposes only application configuration and user settings, with zero access to the underlying OS or VM layer.",
      },
    ];

    return {
      model: "IaaS",
      fullName: meta.fullName,
      matchedRuleId: "S1",
      matchedRuleTitle: "OS / Infrastructure Control Precedence",
      explanation: `${input.projectName} requires direct operating system or infrastructure control. Because neither PaaS nor SaaS permits root VM administration, IaaS is the only service model that meets this requirement.`,
      assumptions,
      advantages: meta.advantages,
      tradeoffs: meta.tradeoffs,
      alternatives,
      conflicts,
    };
  }

  // Rule S2 — Existing complete software product -> SaaS
  if (input.applicationApproach === "existing-software") {
    const meta = SERVICE_MODEL_CATALOG.SaaS;

    if (input.workloadType !== "saas-product" && input.workloadType !== "campus-erp") {
      assumptions.push(
        "Assumes a commercial or turnkey SaaS product exists that covers your required features without custom backend coding."
      );
    } else {
      assumptions.push(
        "Assumes your users can work within the vendor's standard workflows and per-user licensing terms."
      );
    }
    assumptions.push(
      `Pricing in Phase 4 scales linearly with ${input.users.toLocaleString("en-IN")} users (₹150/user/month on the ABES rate card).`
    );

    const alternatives: AlternativeEvaluation<ServiceModelId>[] = [
      {
        model: "PaaS",
        name: SERVICE_MODEL_CATALOG.PaaS.fullName,
        reasonNotSelected:
          "PaaS is built for teams deploying their own custom code, which would add unnecessary engineering work when an existing product suffices.",
      },
      {
        model: "IaaS",
        name: SERVICE_MODEL_CATALOG.IaaS.fullName,
        reasonNotSelected:
          "No OS-level control is required, so managing raw virtual machines and OS patches would create avoidable operational overhead.",
      },
    ];

    return {
      model: "SaaS",
      fullName: meta.fullName,
      matchedRuleId: "S2",
      matchedRuleTitle: "Ready-Made Software Product",
      explanation: `${input.projectName} intends to use an existing complete software product without requiring OS-level access. SaaS lets your ${input.users.toLocaleString("en-IN")} users start immediately while the provider handles hardware, OS, and application updates.`,
      assumptions,
      advantages: meta.advantages,
      tradeoffs: meta.tradeoffs,
      alternatives,
      conflicts,
    };
  }

  // Rule S3 — Custom application without OS control -> PaaS
  const meta = SERVICE_MODEL_CATALOG.PaaS;

  if (input.workloadType === "saas-product") {
    conflicts.push({
      id: "service-note-saas-type-vs-custom",
      severity: "info",
      title: "Note: Workload type is Turnkey SaaS, but approach is Custom Application",
      detail:
        "You are building or deploying custom code for a SaaS product rather than consuming a third-party SaaS app.",
      resolution:
        "Rule S3 (PaaS) is recommended for building and hosting your own SaaS application without managing servers.",
    });
  }

  assumptions.push(
    "Your custom application runs on standard managed runtimes (e.g., Node.js, Python, Java, or standard containers).",
    "You do not need root SSH access, custom kernel modules, or manual OS-level tuning."
  );

  const alternatives: AlternativeEvaluation<ServiceModelId>[] = [
    {
      model: "IaaS",
      name: SERVICE_MODEL_CATALOG.IaaS.fullName,
      reasonNotSelected:
        "OS-level control was not requested, so IaaS would add server administration, patching, and manual hardening burden without added benefit.",
    },
    {
      model: "SaaS",
      name: SERVICE_MODEL_CATALOG.SaaS.fullName,
      reasonNotSelected:
        "You are deploying a custom application rather than subscribing to an existing off-the-shelf software product.",
    },
  ];

  return {
    model: "PaaS",
    fullName: meta.fullName,
    matchedRuleId: "S3",
    matchedRuleTitle: "Custom Application Without OS Control",
    explanation: `${input.projectName} deploys custom application code without needing OS-level control (peak ${input.peakRps} req/s). PaaS gives your developers a managed runtime so they can ship features faster instead of maintaining servers.`,
    assumptions,
    advantages: meta.advantages,
    tradeoffs: meta.tradeoffs,
    alternatives,
    conflicts,
  };
}

/**
 * Deterministic rule-based Deployment Model selector.
 *
 * Precedence order:
 *   D1 (highest): mustStayOnCampus && usesPublicCloudResources -> Hybrid Cloud
 *   D2:           mustStayOnCampus && !usesPublicCloudResources -> Private Cloud
 *   D3:           !mustStayOnCampus && sharedByCommonOrgGroup -> Community Cloud
 *   D4:           !mustStayOnCampus && !sharedByCommonOrgGroup -> Public Cloud
 */
export function recommendDeploymentModel(
  input: WorkloadInput
): DeploymentModelRecommendation {
  const conflicts: RecommendationConflict[] = [];
  const assumptions: string[] = [];

  // Rule D1 — Hybrid Cloud (campus data residency + public cloud resources)
  if (input.mustStayOnCampus && input.usesPublicCloudResources) {
    const meta = DEPLOYMENT_MODEL_CATALOG["Hybrid Cloud"];

    if (input.sharedByCommonOrgGroup) {
      conflicts.push({
        id: "deploy-conflict-hybrid-community",
        severity: "info",
        title: "Hybrid selected alongside shared-organisation requirement",
        detail:
          "You required both campus data residency with public cloud integration and sharing across partner organisations.",
        resolution:
          "Rule D1 (Hybrid Cloud) takes precedence to keep sensitive data anchored on campus while enabling external connectivity. Federation or partner access controls can layer on top for member organisations.",
      });
    }

    assumptions.push(
      "Sensitive records remain on campus servers while public-facing assets, APIs, or peak bursts use public cloud capacity.",
      "Your network supports secure encrypted links (e.g., VPN or private tunnel) between campus and public cloud environments."
    );

    const alternatives: AlternativeEvaluation<DeploymentModelId>[] = [
      {
        model: "Public Cloud",
        name: "Public Cloud",
        reasonNotSelected:
          "Pure Public Cloud violates the requirement to keep restricted data on campus.",
      },
      {
        model: "Private Cloud",
        name: "Private Cloud",
        reasonNotSelected:
          "Pure Private Cloud omits the public cloud resources requested for bursting, CDN, or external reach.",
      },
      {
        model: "Community Cloud",
        name: "Community Cloud",
        reasonNotSelected:
          "Community Cloud pools infrastructure across peer organisations rather than pairing your own campus core with public cloud capacity.",
      },
    ];

    return {
      model: "Hybrid Cloud",
      matchedRuleId: "D1",
      matchedRuleTitle: "Campus Residency + Public Cloud Integration",
      explanation: `${input.projectName} requires data to stay on campus while also using public cloud resources (e.g., peak bursts up to ${input.peakRps} req/s or public delivery). Hybrid Cloud satisfies both by splitting private core data from elastic cloud workloads.`,
      assumptions,
      advantages: meta.advantages,
      tradeoffs: meta.tradeoffs,
      alternatives,
      conflicts,
    };
  }

  // Rule D2 — Private Cloud (strict campus-only)
  if (input.mustStayOnCampus && !input.usesPublicCloudResources) {
    const meta = DEPLOYMENT_MODEL_CATALOG["Private Cloud"];

    if (input.sharedByCommonOrgGroup) {
      conflicts.push({
        id: "deploy-conflict-private-community",
        severity: "warning",
        title: "Conflict: Strict campus-only residency vs shared multi-org infrastructure",
        detail:
          "You required data to remain strictly on campus without public cloud resources, yet also requested infrastructure shared by multiple organisations.",
        resolution:
          "Rule D2 (Private Cloud) takes precedence because strict single-campus residency cannot pool hardware across external organisations. Relax the campus-only constraint to adopt a Community Cloud.",
      });
    }

    assumptions.push(
      "The organisation has (or will procure) dedicated on-campus hardware, power, cooling, and IT administration staff.",
      `On-campus capacity must comfortably serve the peak load (${input.peakRps} req/s) without relying on public cloud bursting.`
    );

    const alternatives: AlternativeEvaluation<DeploymentModelId>[] = [
      {
        model: "Public Cloud",
        name: "Public Cloud",
        reasonNotSelected:
          "Public Cloud stores and processes workloads off campus, conflicting with strict local residency policy.",
      },
      {
        model: "Hybrid Cloud",
        name: "Hybrid Cloud",
        reasonNotSelected:
          "No public cloud resources were requested, so adding hybrid networking would increase complexity unnecessarily.",
      },
      {
        model: "Community Cloud",
        name: "Community Cloud",
        reasonNotSelected:
          "Community infrastructure is shared with external organisations, which conflicts with strict single-campus isolation.",
      },
    ];

    return {
      model: "Private Cloud",
      matchedRuleId: "D2",
      matchedRuleTitle: "Strict Campus-Only Residency",
      explanation: `${input.projectName} mandates that data remain strictly on campus with no public cloud resources. Private Cloud provides single-tenant, campus-controlled isolation and full governance.`,
      assumptions,
      advantages: meta.advantages,
      tradeoffs: meta.tradeoffs,
      alternatives,
      conflicts,
    };
  }

  // Rule D3 — Community Cloud (shared across peer organisations)
  if (input.sharedByCommonOrgGroup) {
    const meta = DEPLOYMENT_MODEL_CATALOG["Community Cloud"];

    if (input.usesPublicCloudResources) {
      conflicts.push({
        id: "deploy-note-community-public",
        severity: "info",
        title: "Note: Public cloud option noted alongside shared consortium",
        detail:
          "You selected both shared consortium infrastructure and public cloud resource usage.",
        resolution:
          "Rule D3 (Community Cloud) is chosen to honor common security and compliance policies across member organisations. Non-sensitive public endpoints can optionally integrate via controlled APIs.",
      });
    }

    assumptions.push(
      "Member organisations share compatible security, audit, and regulatory policies (e.g., an affiliated college consortium).",
      "Governance responsibilities, SLAs, and shared costs are formally agreed upon by participating organisations."
    );

    const alternatives: AlternativeEvaluation<DeploymentModelId>[] = [
      {
        model: "Public Cloud",
        name: "Public Cloud",
        reasonNotSelected:
          "Open multi-tenant public cloud is not tailored to the vetted group of organisations sharing common compliance needs.",
      },
      {
        model: "Private Cloud",
        name: "Private Cloud",
        reasonNotSelected:
          "Running an isolated private cloud solely for one organisation misses the cost and governance benefits of sharing with peer members.",
      },
      {
        model: "Hybrid Cloud",
        name: "Hybrid Cloud",
        reasonNotSelected:
          "Campus-only core data residency was not required, so splitting campus hardware with public cloud is unnecessary.",
      },
    ];

    return {
      model: "Community Cloud",
      matchedRuleId: "D3",
      matchedRuleTitle: "Shared Compliance Consortium",
      explanation: `${input.projectName} serves organisations with common security or compliance requirements without requiring single-campus exclusivity. Community Cloud pools dedicated infrastructure across those vetted members.`,
      assumptions,
      advantages: meta.advantages,
      tradeoffs: meta.tradeoffs,
      alternatives,
      conflicts,
    };
  }

  // Rule D4 — Public Cloud (general workload default)
  const meta = DEPLOYMENT_MODEL_CATALOG["Public Cloud"];

  if (!input.usesPublicCloudResources) {
    assumptions.push(
      "Because neither strict campus residency nor multi-organisation sharing was selected, Public Cloud is assumed to be acceptable as the lowest-friction baseline."
    );
  }
  assumptions.push(
    "Data is allowed to reside on third-party managed cloud infrastructure outside the campus network.",
    "Standard encryption in transit (HTTPS) and access controls (IAM) satisfy your security baseline."
  );

  const alternatives: AlternativeEvaluation<DeploymentModelId>[] = [
    {
      model: "Private Cloud",
      name: "Private Cloud",
      reasonNotSelected:
        "No strict campus-only requirement exists, so purchasing and maintaining dedicated private hardware would raise upfront costs unnecessarily.",
    },
    {
      model: "Hybrid Cloud",
      name: "Hybrid Cloud",
      reasonNotSelected:
        "With no on-campus data anchor required, splitting infrastructure across two environments only adds networking and management overhead.",
    },
    {
      model: "Community Cloud",
      name: "Community Cloud",
      reasonNotSelected:
        "Infrastructure is not being shared by a group of organisations with common sector compliance mandates.",
    },
  ];

  return {
    model: "Public Cloud",
    matchedRuleId: "D4",
    matchedRuleTitle: "General Workload Default",
    explanation: `${input.projectName} has no strict campus-only residency mandate and is not shared across a regulated multi-organisation group. Public Cloud offers zero upfront hardware cost and elastic scaling for workloads up to ${input.peakRps} req/s.`,
    assumptions,
    advantages: meta.advantages,
    tradeoffs: meta.tradeoffs,
    alternatives,
    conflicts,
  };
}

/**
 * Checks for cross-cutting tensions between the chosen Service Model and Deployment Model.
 */
function detectCrossModelNotes(
  service: ServiceModelRecommendation,
  deployment: DeploymentModelRecommendation
): RecommendationConflict[] {
  const notes: RecommendationConflict[] = [];

  if (service.model === "SaaS" && deployment.model === "Private Cloud") {
    notes.push({
      id: "cross-saas-private",
      severity: "warning",
      title: "SaaS + Private Cloud compatibility check",
      detail:
        "Most commercial SaaS subscriptions are hosted on vendor-operated Public Clouds, which can conflict with strict campus-only Private Cloud residency.",
      resolution:
        "Verify whether your SaaS vendor offers a dedicated on-premise/private-hosted edition, or consider deploying a self-hosted ERP on your Private Cloud.",
    });
  } else if (service.model === "SaaS" && deployment.model === "Hybrid Cloud") {
    notes.push({
      id: "cross-saas-hybrid",
      severity: "info",
      title: "SaaS + Hybrid Cloud integration note",
      detail:
        "When combining ready-made SaaS with on-campus data, ensure clear boundaries so restricted records stay on campus while SaaS handles approved workflows.",
      resolution:
        "Use single sign-on (SSO) and strict API data filtering between your campus database and the SaaS tenant.",
    });
  } else if (service.model === "SaaS" && deployment.model === "Community Cloud") {
    notes.push({
      id: "cross-saas-community",
      severity: "info",
      title: "SaaS + Community Cloud governance note",
      detail:
        "Confirm that the SaaS vendor meets the shared compliance standards and data-sharing agreements of all participating organisations.",
      resolution:
        "Prefer sector-certified SaaS providers that offer dedicated community tenants or shared audit reporting.",
    });
  }

  return notes;
}

/**
 * Top-level entry point for CloudWise Phase 3 recommendations.
 *
 * Pure, deterministic, and independent of React: calling it twice with the
 * same WorkloadInput always produces the exact same RecommendationResult.
 */
export function generateCloudRecommendation(
  input: WorkloadInput
): RecommendationResult {
  const errors = collectEngineInputErrors(input);
  if (errors.length > 0) {
    return {
      ok: false,
      errors,
    };
  }

  const serviceModel = recommendServiceModel(input);
  const deploymentModel = recommendDeploymentModel(input);
  const crossModelNotes = detectCrossModelNotes(serviceModel, deploymentModel);

  return {
    ok: true,
    serviceModel,
    deploymentModel,
    crossModelNotes,
    evaluatedAtContext: {
      projectName: input.projectName.trim(),
      users: input.users,
      avgRps: input.avgRps,
      peakRps: input.peakRps,
      storageGb: input.storageGb,
      dataTransferGb: input.dataTransferGb,
    },
  };
}
