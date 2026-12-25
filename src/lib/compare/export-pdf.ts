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

/**
 * Generates and downloads a real PDF comparison report directly from the
 * currently selected saved scenarios. Uses dynamic imports so jsPDF is only
 * downloaded when a user clicks Export PDF.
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
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const scenarios = report.scenarios;
  const cols = scenarios.map((s) => s.title);

  // Header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 68, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("CloudWise — Scenario Comparison Report", margin, 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const generatedLabel = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(report.generatedAt));
  doc.text(
    `ABES Engineering College · Problem Statement 2 · Generated ${generatedLabel}`,
    margin,
    50
  );

  doc.setTextColor(15, 23, 42);
  let y = 92;

  // Selected scenarios summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Compared Scenarios (${scenarios.length})`, margin, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const namesLine = scenarios.map((s, idx) => `${idx + 1}. ${s.title}`).join("   |   ");
  const wrappedNames = doc.splitTextToSize(namesLine, contentWidth) as string[];
  doc.text(wrappedNames, margin, y);
  y += wrappedNames.length * 12 + 8;

  // Helper to get next table Y position safely from jsPDF autotable metadata
  const getLastY = (): number => {
    const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
    return (withTable.lastAutoTable?.finalY ?? y) + 22;
  };

  // 1. Workload Details Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Workload Metric", ...cols]],
    body: [
      ["Project Name", ...scenarios.map((s) => s.projectName)],
      ["Workload Type", ...scenarios.map((s) => s.workloadType)],
      ["Users", ...scenarios.map((s) => formatPdfNumber(s.users))],
      ["Average RPS", ...scenarios.map((s) => formatPdfNumber(s.avgRps, " req/s"))],
      ["Peak RPS", ...scenarios.map((s) => formatPdfNumber(s.peakRps, " req/s"))],
      ["Storage", ...scenarios.map((s) => formatPdfNumber(s.storageGb, " GB"))],
      [
        "Monthly Egress",
        ...scenarios.map((s) => formatPdfNumber(s.dataTransferGb, " GB")),
      ],
    ],
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = getLastY();

  // 2. Cloud Recommendations Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Recommendation Metric", ...cols]],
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
    headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = getLastY();

  // 3. Monthly Cost Comparison Table (ABES Rate Card)
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Monthly Cost Comparison (ABES Rate Card)", ...cols]],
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
            ? `${formatPdfCurrency(s.costPerUserInr)}/user`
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
    headStyles: { fillColor: [4, 120, 87], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = getLastY();

  // 4. Elastic Scaling Comparison Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Elastic Scaling Comparison (720 hrs/mo)", ...cols]],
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
    headStyles: { fillColor: [180, 83, 9], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = getLastY();

  // 5. Final Decision Summary
  if (y + 110 > doc.internal.pageSize.getHeight() - margin) {
    doc.addPage();
    y = margin + 12;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Deterministic Decision Summary", margin, y);
  y += 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(report.verdict.headline, margin, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const verdictLines = doc.splitTextToSize(
    report.verdict.explanation,
    contentWidth
  ) as string[];
  doc.text(verdictLines, margin, y);
  y += verdictLines.length * 12 + 10;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Dimension", "Leading Scenario(s)", "Detail"]],
    body: [
      [
        report.leaders.cheapestInfrastructure.label,
        report.leaders.cheapestInfrastructure.winnerTitles.join(" & ") || "N/A",
        report.leaders.cheapestInfrastructure.detail.replace(/₹/g, "INR "),
      ],
      [
        report.leaders.bestCostEfficiency.label,
        report.leaders.bestCostEfficiency.winnerTitles.join(" & ") || "N/A",
        report.leaders.bestCostEfficiency.detail.replace(/₹/g, "INR "),
      ],
      [
        report.leaders.lowestSlaBreaches.label,
        report.leaders.lowestSlaBreaches.winnerTitles.join(" & ") || "N/A",
        report.leaders.lowestSlaBreaches.detail.replace(/₹/g, "INR "),
      ],
      [
        report.leaders.highestScalingSavings.label,
        report.leaders.highestScalingSavings.winnerTitles.join(" & ") || "N/A",
        report.leaders.highestScalingSavings.detail.replace(/₹/g, "INR "),
      ],
    ],
    headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
  });

  // Footer note on final page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CloudWise · Fictional ABES academic pricing (INR) · Page ${i} of ${pageCount}`,
      margin,
      doc.internal.pageSize.getHeight() - 16
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `cloudwise-comparison-${stamp}.pdf`;
  doc.save(filename);
  return filename;
}
