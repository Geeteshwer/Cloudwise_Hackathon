import type { ScenarioComparisonReport } from "@/types/compare";

function formatPdfCurrency(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return "N/A";
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
  return `INR ${formatted}`;
}

function formatPdfNumber(value: number | null, suffix = ""): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  return `${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value)}${suffix}`;
}

function sanitizePdfText(text: string): string {
  return text.replace(/₹/g, "INR ");
}

/**
 * Generates and downloads a formatted, presentation-ready PDF comparison report
 * directly in the browser from the currently selected saved scenarios.
 *
 * Uses dynamic imports so jsPDF + autotable never bloat the initial page bundle.
 * Built-in Helvetica fonts are used with "INR " currency formatting so no missing
 * Unicode glyph boxes appear across PDF viewers.
 */
export async function exportComparisonPdf(
  report: ScenarioComparisonReport
): Promise<string> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({
    orientation: report.scenarios.length >= 3 ? "landscape" : "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const scenarios = report.scenarios;
  const cols = scenarios.map((s) =>
    s.title.length > 26 ? `${s.title.slice(0, 24)}…` : s.title
  );

  // Branded header banner (Midnight navy + electric blue / cyan accent bar)
  doc.setFillColor(6, 11, 24);
  doc.rect(0, 0, pageWidth, 74, "F");
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 74, pageWidth * 0.68, 4, "F");
  doc.setFillColor(8, 145, 178);
  doc.rect(pageWidth * 0.68, 74, pageWidth * 0.32, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.text("CloudWise", margin, 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(147, 197, 253);
  doc.text("Cloud Infrastructure Analysis Report", margin + 98, 32);

  const generatedLabel = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(report.generatedAt));
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Cloud Infrastructure Intelligence & Cost Optimization  |  Generated: ${generatedLabel}`,
    margin,
    54
  );

  let y = 98;

  // Executive KPI summary strip (4 balanced cards)
  const kpiGap = 10;
  const kpiWidth = (contentWidth - kpiGap * 3) / 4;
  const kpiHeight = 52;
  const kpis = [
    {
      label: "SCENARIOS COMPARED",
      value: `${scenarios.length} Saved Scenarios`,
      sub: "Loaded from Neon PostgreSQL",
    },
    {
      label: "LOWEST MONTHLY OPTION",
      value:
        report.leaders.cheapestInfrastructure.value !== null
          ? formatPdfCurrency(report.leaders.cheapestInfrastructure.value)
          : "N/A",
      sub:
        report.leaders.cheapestInfrastructure.winnerTitles.join(" & ") || "N/A",
    },
    {
      label: "FEWEST SLA BREACHES",
      value:
        report.leaders.lowestSlaBreaches.value !== null
          ? `${report.leaders.lowestSlaBreaches.value} hr(s) / 24h`
          : "N/A",
      sub: report.leaders.lowestSlaBreaches.winnerTitles.join(" & ") || "N/A",
    },
    {
      label: "TOP SCALING SAVINGS",
      value:
        report.leaders.highestScalingSavings.value !== null
          ? formatPdfCurrency(report.leaders.highestScalingSavings.value)
          : "N/A",
      sub:
        report.leaders.highestScalingSavings.winnerTitles.join(" & ") || "N/A",
    },
  ];

  kpis.forEach((kpi, index) => {
    const x = margin + index * (kpiWidth + kpiGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, kpiWidth, kpiHeight, 5, 5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 8, y + 14);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(kpi.value, kpiWidth - 16)[0] ?? kpi.value, x + 8, y + 30);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(doc.splitTextToSize(kpi.sub, kpiWidth - 16)[0] ?? kpi.sub, x + 8, y + 43);
  });

  y += kpiHeight + 18;

  // Compared scenario full titles
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Included Scenarios", margin, y);
  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const scenarioLine = scenarios
    .map((s, idx) => `${idx + 1}. ${s.title} (${s.projectName})`)
    .join("   |   ");
  const wrappedScenarios = doc.splitTextToSize(
    scenarioLine,
    contentWidth
  ) as string[];
  doc.text(wrappedScenarios, margin, y);
  y += wrappedScenarios.length * 11 + 10;

  const getNextY = (fallback: number): number => {
    const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
    return (withTable.lastAutoTable?.finalY ?? fallback) + 18;
  };

  const sharedTableOptions = {
    margin: { left: margin, right: margin, bottom: 38 },
    showHead: "everyPage" as const,
    rowPageBreak: "avoid" as const,
    styles: {
      fontSize: scenarios.length >= 4 ? 7.5 : 8.2,
      cellPadding: 5,
      overflow: "linebreak" as const,
    },
    columnStyles: {
      0: { cellWidth: scenarios.length >= 4 ? 140 : 160, fontStyle: "bold" as const },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
  };

  // 1. Workload Summary Table
  autoTable(doc, {
    ...sharedTableOptions,
    startY: y,
    head: [["1. Workload Summary", ...cols]],
    body: [
      ["Project Name", ...scenarios.map((s) => s.projectName)],
      ["Workload Type", ...scenarios.map((s) => s.workloadType)],
      ["Users", ...scenarios.map((s) => formatPdfNumber(s.users))],
      ["Average RPS", ...scenarios.map((s) => formatPdfNumber(s.avgRps, " req/s"))],
      ["Peak RPS", ...scenarios.map((s) => formatPdfNumber(s.peakRps, " req/s"))],
      ["Storage", ...scenarios.map((s) => formatPdfNumber(s.storageGb, " GB"))],
      [
        "Monthly Data Transfer",
        ...scenarios.map((s) => formatPdfNumber(s.dataTransferGb, " GB")),
      ],
    ],
    headStyles: { fillColor: [30, 41, 59] },
  });
  y = getNextY(y);

  // 2. Cloud Recommendations Table
  autoTable(doc, {
    ...sharedTableOptions,
    startY: y,
    head: [["2. Cloud Recommendations", ...cols]],
    body: [
      [
        "Service Model",
        ...scenarios.map((s) =>
          s.serviceModel
            ? `${s.serviceModel}${s.serviceRuleId ? ` (Rule ${s.serviceRuleId})` : ""}`
            : "N/A"
        ),
      ],
      [
        "Deployment Model",
        ...scenarios.map((s) =>
          s.deploymentModel
            ? `${s.deploymentModel}${s.deploymentRuleId ? ` (Rule ${s.deploymentRuleId})` : ""}`
            : "N/A"
        ),
      ],
      [
        "Application Approach",
        ...scenarios.map((s) => s.applicationApproach ?? "N/A"),
      ],
      [
        "Warnings / Notes",
        ...scenarios.map((s) =>
          s.warningCount > 0 ? `${s.warningCount} note(s)` : "None"
        ),
      ],
    ],
    headStyles: { fillColor: [37, 99, 235] },
  });
  y = getNextY(y);

  // 3. Five-Way Monthly Cost Comparison Table
  autoTable(doc, {
    ...sharedTableOptions,
    startY: y,
    head: [["3. Monthly Cost Comparison (Simulation Rate Card)", ...cols]],
    body: [
      [
        "On-Demand IaaS",
        ...scenarios.map((s) => formatPdfCurrency(s.iaasOnDemandMonthly)),
      ],
      [
        "Reserved IaaS (-40% compute)",
        ...scenarios.map((s) => formatPdfCurrency(s.iaasReservedMonthly)),
      ],
      ["PaaS (Fixed Peak)", ...scenarios.map((s) => formatPdfCurrency(s.paasMonthly))],
      ["SaaS (Per User)", ...scenarios.map((s) => formatPdfCurrency(s.saasMonthly))],
      [
        "On-Premise (Amortised)",
        ...scenarios.map((s) => formatPdfCurrency(s.onPremiseMonthly)),
      ],
      [
        "Cheapest Option",
        ...scenarios.map((s) =>
          s.cheapestOptionLabel && s.cheapestOptionMonthly !== null
            ? `${s.cheapestOptionLabel}: ${formatPdfCurrency(s.cheapestOptionMonthly)}`
            : "N/A"
        ),
      ],
      [
        "Cost Per User (Cheapest)",
        ...scenarios.map((s) =>
          s.costPerUserInr !== null
            ? `${formatPdfCurrency(s.costPerUserInr)}/user/mo`
            : "N/A"
        ),
      ],
      [
        "Savings vs Most Expensive",
        ...scenarios.map((s) =>
          s.savingsVsMostExpensiveInr !== null
            ? `${formatPdfCurrency(s.savingsVsMostExpensiveInr)} (${s.savingsVsMostExpensivePct ?? 0}%)`
            : "N/A"
        ),
      ],
    ],
    headStyles: { fillColor: [4, 120, 87] },
  });
  y = getNextY(y);

  // 4. Elastic Scaling Metrics Table
  autoTable(doc, {
    ...sharedTableOptions,
    startY: y,
    head: [["4. Elastic Scaling Comparison (30 Days = 720 Hours)", ...cols]],
    body: [
      [
        "Compute Profile",
        ...scenarios.map((s) => s.computeProfileName ?? "N/A"),
      ],
      [
        "Fixed Compute Cost",
        ...scenarios.map((s) => formatPdfCurrency(s.fixedComputeMonthly)),
      ],
      [
        "Elastic Compute Cost",
        ...scenarios.map((s) => formatPdfCurrency(s.elasticComputeMonthly)),
      ],
      [
        "Monthly Scaling Savings",
        ...scenarios.map((s) =>
          s.scalingSavingsMonthly !== null
            ? `${formatPdfCurrency(s.scalingSavingsMonthly)} (${s.scalingSavingsPct ?? 0}%)`
            : "N/A"
        ),
      ],
      [
        "SLA Breach Hours (per 24h)",
        ...scenarios.map((s) => formatPdfNumber(s.slaBreachHours, " hrs")),
      ],
      [
        "Total Unmet Capacity",
        ...scenarios.map((s) => formatPdfNumber(s.unmetCapacityRps, " req/s")),
      ],
      [
        "Avg Utilisation / Waste",
        ...scenarios.map((s) =>
          s.elasticUtilisationPct !== null && s.elasticWastePct !== null
            ? `${s.elasticUtilisationPct}% / ${s.elasticWastePct}% waste`
            : "N/A"
        ),
      ],
    ],
    headStyles: { fillColor: [180, 83, 9] },
  });
  y = getNextY(y);

  // 5. Decision Leaders & Verdict (keep heading + verdict together)
  if (y + 150 > pageHeight - 40) {
    doc.addPage();
    y = margin + 8;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("5. Deterministic Decision Summary", margin, y);
  y += 15;

  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  const verdictWrapped = doc.splitTextToSize(
    sanitizePdfText(report.verdict.explanation),
    contentWidth - 20
  ) as string[];
  const boxHeight = 30 + verdictWrapped.length * 11;
  doc.roundedRect(margin, y, contentWidth, boxHeight, 5, 5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(29, 78, 216);
  doc.text(sanitizePdfText(report.verdict.headline), margin + 10, y + 15);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  doc.text(verdictWrapped, margin + 10, y + 29);
  y += boxHeight + 14;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 38 },
    showHead: "everyPage",
    rowPageBreak: "avoid",
    head: [["Decision Dimension", "Leading Scenario(s)", "Summary"]],
    body: [
      [
        report.leaders.cheapestInfrastructure.label,
        report.leaders.cheapestInfrastructure.winnerTitles.join(" & ") || "N/A",
        sanitizePdfText(report.leaders.cheapestInfrastructure.detail),
      ],
      [
        report.leaders.bestCostEfficiency.label,
        report.leaders.bestCostEfficiency.winnerTitles.join(" & ") || "N/A",
        sanitizePdfText(report.leaders.bestCostEfficiency.detail),
      ],
      [
        report.leaders.lowestSlaBreaches.label,
        report.leaders.lowestSlaBreaches.winnerTitles.join(" & ") || "N/A",
        sanitizePdfText(report.leaders.lowestSlaBreaches.detail),
      ],
      [
        report.leaders.highestScalingSavings.label,
        report.leaders.highestScalingSavings.winnerTitles.join(" & ") || "N/A",
        sanitizePdfText(report.leaders.highestScalingSavings.detail),
      ],
    ],
    styles: { fontSize: 8.2, cellPadding: 5, overflow: "linebreak" },
    columnStyles: {
      0: { cellWidth: 145, fontStyle: "bold" },
      1: { cellWidth: 120 },
    },
    headStyles: { fillColor: [15, 23, 42] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = getNextY(y);

  // 6. Important Assumptions & Methodology
  if (y + 96 > pageHeight - 40) {
    doc.addPage();
    y = margin + 8;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("6. Important Assumptions & Methodology", margin, y);
  y += 13;

  const assumptions = [
    "- Pricing uses the configurable CloudWise simulation rate card (INR), not live AWS, Azure, or GCP billing.",
    "- Monthly billing period is 30 days (720 hours). Target utilisation is 70%; minimum instances = 1; scale-up delay = 1 hour.",
    "- SaaS includes storage (INR 2/GB/mo) and egress (INR 5/GB) to maintain apples-to-apples comparison parity.",
    "- On-Premise uses 36-month hardware amortisation (INR 2,40,000 / 36) plus INR 3,000/month upkeep.",
    "- Shared scenario URLs are publicly readable via UUID without authentication. Avoid including confidential data.",
  ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  assumptions.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, contentWidth) as string[];
    doc.text(wrapped, margin, y);
    y += wrapped.length * 10 + 3;
  });

  // Consistent footer + page numbers on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 28, pageWidth - margin, pageHeight - 28);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "CloudWise  |  Cloud Infrastructure Intelligence & Cost Optimization  |  Simulation Rate Card (INR)",
      margin,
      pageHeight - 15
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 15,
      { align: "right" }
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `cloudwise-comparison-${stamp}.pdf`;
  doc.save(filename);
  return filename;
}
