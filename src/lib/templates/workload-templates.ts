import type {
  ApplicationApproachOption,
  TrafficStats,
  WorkloadFormState,
  WorkloadInput,
  WorkloadTemplate,
  WorkloadTemplateId,
  WorkloadTypeOption,
} from "@/types/workload";

export const HOURS_IN_DAY = 24;

export const APPLICATION_APPROACH_OPTIONS: readonly ApplicationApproachOption[] = [
  {
    value: "existing-software",
    label: "Use an existing complete software product",
    description:
      "Subscribe to ready-made software (e.g., managed ERP, email, or CRM) with no server or app code to maintain.",
  },
  {
    value: "custom-app",
    label: "Deploy a custom application",
    description:
      "Build and push your own code without managing virtual machines, patching, or OS settings.",
  },
  {
    value: "infrastructure-control",
    label: "Require direct infrastructure / OS control",
    description:
      "Manage VMs directly with root access, custom OS packages, kernel tuning, or specialised runtimes.",
  },
] as const;

export const WORKLOAD_TYPE_OPTIONS: readonly WorkloadTypeOption[] = [
  {
    value: "campus-erp",
    label: "College / Campus ERP",
    description: "Attendance, grading, fees, and internal academic systems.",
  },
  {
    value: "food-delivery",
    label: "Food Delivery Platform",
    description: "Meal-time spikes with live order tracking and partner APIs.",
  },
  {
    value: "ecommerce",
    label: "E-commerce Storefront",
    description: "Product catalog, checkout traffic surges, and media assets.",
  },
  {
    value: "student-portal",
    label: "Student Portal / LMS",
    description: "Notices, assignments, timetables, and exam-result lookups.",
  },
  {
    value: "web-app",
    label: "General Web Application",
    description: "Customer-facing startup website or dashboard app.",
  },
  {
    value: "api-backend",
    label: "API / Microservices Backend",
    description: "Headless REST or mobile app backend service.",
  },
  {
    value: "saas-product",
    label: "Turnkey SaaS Product",
    description: "Ready-to-use subscription software for team workflows.",
  },
] as const;

/**
 * Formats an hour index (0–23) into a 24-hour label like "00:00" or "23:00".
 */
export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/**
 * Calculates summary statistics directly from a 24-hour traffic curve.
 */
export function computeTrafficStats(hourlyTraffic: readonly number[]): TrafficStats {
  if (hourlyTraffic.length === 0) {
    return {
      peakRps: 0,
      peakHour: 0,
      averageRps: 0,
      minRps: 0,
      totalRpsSum: 0,
    };
  }

  let peakRps = -Infinity;
  let peakHour = 0;
  let minRps = Infinity;
  let sum = 0;

  for (let hour = 0; hour < hourlyTraffic.length; hour += 1) {
    const value = hourlyTraffic[hour];
    if (!Number.isFinite(value)) continue;
    sum += value;
    if (value > peakRps) {
      peakRps = value;
      peakHour = hour;
    }
    if (value < minRps) {
      minRps = value;
    }
  }

  if (peakRps === -Infinity) {
    return { peakRps: 0, peakHour: 0, averageRps: 0, minRps: 0, totalRpsSum: 0 };
  }

  const averageRps = Math.round((sum / hourlyTraffic.length) * 10) / 10;

  return {
    peakRps: Math.round(peakRps * 10) / 10,
    peakHour,
    averageRps,
    minRps: Math.round(minRps * 10) / 10,
    totalRpsSum: Math.round(sum * 10) / 10,
  };
}

function buildTemplateSample(
  params: Omit<WorkloadInput, "avgRps" | "peakRps">
): WorkloadInput {
  const stats = computeTrafficStats(params.hourlyTraffic);
  return {
    ...params,
    avgRps: stats.averageRps,
    peakRps: stats.peakRps,
  };
}

/**
 * Predefined workload templates.
 *
 * NOTE: Every value below is ILLUSTRATIVE sample data to help startups and
 * students explore scenarios quickly. These are NOT official ABES rate-card
 * parameters (official parameters live exclusively in src/config/rate-card.ts).
 */
export const WORKLOAD_TEMPLATES: readonly WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    shortTag: "On-Campus",
    description:
      "Academic administration system with daytime lecture and attendance spikes.",
    highlights: "3,200 users · Peak 185 req/s · Campus data residency",
    sample: buildTemplateSample({
      projectName: "Enterprise Campus ERP (Sample)",
      users: 3200,
      storageGb: 400,
      dataTransferGb: 250,
      requiresOsControl: false,
      mustStayOnCampus: true,
      applicationApproach: "existing-software",
      usesPublicCloudResources: false,
      sharedByCommonOrgGroup: false,
      workloadType: "campus-erp",
      templateId: "college-erp",
      hourlyTraffic: [
        15, 10, 8, 8, 12, 22, 45, 85, 140, 185, 175, 160,
        115, 145, 170, 155, 120, 75, 50, 42, 36, 30, 24, 18,
      ],
    }),
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    shortTag: "Dual-Peak",
    description:
      "Delivery startup with sharp lunch and dinner ordering surges plus OS tuning.",
    highlights: "8,500 users · Peak 420 req/s · Lunch & dinner spikes",
    sample: buildTemplateSample({
      projectName: "CampusBite Delivery (Sample)",
      users: 8500,
      storageGb: 250,
      dataTransferGb: 600,
      requiresOsControl: true,
      mustStayOnCampus: false,
      applicationApproach: "infrastructure-control",
      usesPublicCloudResources: true,
      sharedByCommonOrgGroup: false,
      workloadType: "food-delivery",
      templateId: "food-delivery",
      hourlyTraffic: [
        45, 25, 18, 12, 15, 22, 40, 70, 95, 115, 165, 290,
        360, 310, 185, 130, 140, 195, 310, 420, 395, 290, 165, 85,
      ],
    }),
  },
  {
    id: "ecommerce",
    name: "E-commerce",
    shortTag: "High Egress",
    description:
      "Online retail storefront with heavy evening browsing, checkout peaks, and media egress.",
    highlights: "12,000 users · Peak 520 req/s · Heavy egress & storage",
    sample: buildTemplateSample({
      projectName: "ShopEase Retail (Sample)",
      users: 12000,
      storageGb: 800,
      dataTransferGb: 1200,
      requiresOsControl: false,
      mustStayOnCampus: false,
      applicationApproach: "custom-app",
      usesPublicCloudResources: true,
      sharedByCommonOrgGroup: false,
      workloadType: "ecommerce",
      templateId: "ecommerce",
      hourlyTraffic: [
        70, 45, 30, 25, 25, 35, 65, 110, 160, 210, 245, 275,
        290, 270, 250, 265, 310, 385, 460, 520, 495, 410, 240, 125,
      ],
    }),
  },
  {
    id: "student-portal",
    name: "Student Portal",
    shortTag: "Balanced",
    description:
      "Campus portal for notes, timetables, and late-evening assignment submissions.",
    highlights: "2,000 users · Peak 130 req/s · Lightweight campus load",
    sample: buildTemplateSample({
      projectName: "ScholarHub Portal (Sample)",
      users: 2000,
      storageGb: 180,
      dataTransferGb: 150,
      requiresOsControl: false,
      mustStayOnCampus: true,
      applicationApproach: "custom-app",
      usesPublicCloudResources: true,
      sharedByCommonOrgGroup: false,
      workloadType: "student-portal",
      templateId: "student-portal",
      hourlyTraffic: [
        20, 14, 10, 8, 8, 12, 22, 48, 82, 105, 98, 92,
        75, 88, 96, 90, 80, 72, 85, 110, 130, 122, 84, 42,
      ],
    }),
  },
  {
    id: "custom",
    name: "Custom Workload",
    shortTag: "Editable",
    description:
      "Start with a clean baseline and customize every workload field and hourly traffic value.",
    highlights: "500 users · Starter 60 req/s · Fully customisable",
    sample: buildTemplateSample({
      projectName: "My Startup App",
      users: 500,
      storageGb: 50,
      dataTransferGb: 100,
      requiresOsControl: false,
      mustStayOnCampus: false,
      applicationApproach: "custom-app",
      usesPublicCloudResources: true,
      sharedByCommonOrgGroup: false,
      workloadType: "web-app",
      templateId: "custom",
      hourlyTraffic: Array.from({ length: HOURS_IN_DAY }, (_, hour) => {
        if (hour < 6) return 15;
        if (hour < 9) return 30;
        if (hour < 18) return 55;
        if (hour < 22) return 60;
        return 25;
      }),
    }),
  },
] as const;

export function getTemplateById(id: WorkloadTemplateId): WorkloadTemplate {
  return (
    WORKLOAD_TEMPLATES.find((template) => template.id === id) ??
    WORKLOAD_TEMPLATES[0]
  );
}

/**
 * Converts a typed WorkloadInput into editable string-based form state.
 */
export function workloadInputToFormState(input: WorkloadInput): WorkloadFormState {
  return {
    projectName: input.projectName,
    users: String(input.users),
    avgRps: String(input.avgRps),
    peakRps: String(input.peakRps),
    storageGb: String(input.storageGb),
    dataTransferGb: String(input.dataTransferGb),
    requiresOsControl: input.requiresOsControl,
    mustStayOnCampus: input.mustStayOnCampus,
    applicationApproach: input.applicationApproach,
    usesPublicCloudResources: input.usesPublicCloudResources,
    sharedByCommonOrgGroup: input.sharedByCommonOrgGroup,
    workloadType: input.workloadType,
    templateId: input.templateId,
    hourlyTraffic: input.hourlyTraffic.map((value) => String(value)),
  };
}
