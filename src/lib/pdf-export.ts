'use client';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { EstimateResult } from '@/types/cloudwise';

function pdfInr(amount: number): string {
  // Standard jsPDF Helvetica font does not contain the Unicode ₹ glyph
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`;
}

export function exportEstimateToPdf(estimate: EstimateResult, scenarioId?: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { workload, stats, recommendation, costOptions, elasticity, breakEven, mixedPlanBest } =
    estimate;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text('CloudWise - Cloud Architecture & Cost Report', 14, 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `ABES Cloud Hackathon 2026 (Simulated Rate Card) | Target Util: ${Math.round(
      estimate.parameters.targetUtilisation * 100
    )}% | Min: ${estimate.parameters.minInstances} | Delay: ${
      estimate.parameters.scaleUpDelayHours
    }h | 720h/mo`,
    14,
    20
  );

  // Metadata
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`Scenario: ${workload.name}`, 14, 38);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    [
      scenarioId ? `Scenario ID: ${scenarioId}` : 'Draft Estimate',
      `Type: ${workload.workloadType}`,
      `Users: ${workload.users.toLocaleString('en-IN')}`,
      `Generated: ${new Date(estimate.generatedAt).toLocaleString('en-IN')}`,
    ].join('   |   '),
    14,
    44
  );

  let y = 49;
  if (workload.description) {
    const lines = doc.splitTextToSize(workload.description, 182);
    doc.text(lines, 14, y);
    y += lines.length * 4 + 2;
  }

  // Workload summary
  autoTable(doc, {
    startY: y,
    head: [['Parameter', 'Value', 'Parameter', 'Value']],
    body: [
      [
        'Peak Traffic',
        `${stats.peakRps} req/s (${stats.peakHourLabel})`,
        'Storage',
        `${workload.storageGb} GB (${pdfInr(estimate.storageCostInr)}/mo)`,
      ],
      [
        'Average Traffic',
        `${stats.avgRps} req/s (${stats.peakToAvgRatio}x ratio)`,
        'Data Transfer Out',
        `${workload.dataOutGb} GB (${pdfInr(estimate.transferCostInr)}/mo)`,
      ],
      [
        'OS-Level Control',
        workload.osControlRequired ? 'Yes' : 'No',
        'Data On Campus',
        workload.dataOnCampus ? 'Yes' : 'No',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    margin: { left: 14, right: 14 },
  });

  // Recommendation banner
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(14, y, 182, 30, 2, 2, 'FD');

  doc.setTextColor(30, 64, 175);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(
    `Recommended: ${recommendation.serviceModel} (Rule ${recommendation.serviceRuleId})  +  ${recommendation.deploymentModel} Cloud (Rule ${recommendation.deploymentRuleId})`,
    18,
    y + 7
  );
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const reasonLines = doc.splitTextToSize(
    `Service: ${recommendation.serviceReason}\nDeployment: ${recommendation.deploymentReason}`,
    174
  );
  doc.text(reasonLines, 18, y + 13);

  // Cost table
  y += 37;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Monthly Cost Comparison (30-Day / 720-Hour Month)', 14, y);

  autoTable(doc, {
    startY: y + 3,
    head: [['Option', 'Compute', 'Storage', 'Transfer', 'Total / Month']],
    body: costOptions.map((opt) => [
      opt.isCheapest ? `${opt.label} [LOWEST]` : opt.label,
      pdfInr(opt.computeInr),
      pdfInr(opt.storageInr),
      pdfInr(opt.transferInr),
      pdfInr(opt.totalMonthlyInr),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [29, 78, 216], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.2 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // Highlights
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Elasticity & Optimization Summary', 14, y);

  autoTable(doc, {
    startY: y + 3,
    head: [['Metric', 'Result']],
    body: [
      ['Elasticity VM Tier', `${elasticity.selectedVmName} (effective ${elasticity.effectiveCapacityRps} req/s @ 70% util)`],
      ['Fixed Peak Cost vs Elastic Cost', `${pdfInr(elasticity.monthlyFixedPeakComputeInr)} vs ${pdfInr(elasticity.monthlyElasticComputeInr)}`],
      ['Money Saved by Scaling', `${pdfInr(elasticity.moneySavedMonthlyInr)}/mo (${elasticity.savingsPct}%)`],
      ['Over-Provisioning Waste', `${elasticity.overProvisioningWastePct}%`],
      [
        'SLA Breach Hours (1h delay)',
        elasticity.slaBreachCount > 0
          ? `${elasticity.slaBreachCount} hour(s): ${elasticity.slaBreachHours.map((h) => h.hourLabel).join(', ')}`
          : '0 breaches',
      ],
      [
        'Optimal Mixed Plan (Bonus)',
        `${mixedPlanBest.vmName}: ${mixedPlanBest.mixed.reservedCount} reserved + on-demand peaks (${pdfInr(mixedPlanBest.mixed.totalComputeInr)}/mo compute)`,
      ],
      [
        'On-Premise Break-Even',
        breakEven.breakEvenMonths.vsOnDemandIaas
          ? `Month ${breakEven.breakEvenMonths.vsOnDemandIaas} vs On-Demand IaaS (CapEx ${pdfInr(breakEven.upfrontCapexInr)})`
          : 'Cloud remains cheaper indefinitely',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.2 },
    margin: { left: 14, right: 14 },
  });

  // Page 2: 24-hour schedule
  doc.addPage();
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('24-Hour Elasticity Simulation Table', 14, 16);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `VM: ${elasticity.selectedVmName} | Nominal: ${elasticity.capacityRps} req/s | Effective (70%): ${elasticity.effectiveCapacityRps} req/s | Scale-up delay: ${estimate.parameters.scaleUpDelayHours}h`,
    14,
    22
  );

  autoTable(doc, {
    startY: 26,
    head: [['Hour', 'Traffic (req/s)', 'Needed', 'Available', 'Fixed Peak', 'SLA Status']],
    body: elasticity.hourly.map((pt) => [
      pt.hourLabel,
      String(pt.rps),
      String(pt.neededInstances),
      String(pt.activeInstances),
      String(pt.fixedPeakInstances),
      pt.isSlaBreach ? `BREACH (-${pt.deficitInstances})` : 'OK',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [29, 78, 216], fontSize: 8 },
    bodyStyles: { fontSize: 7.8 },
    didParseCell(hookData) {
      if (
        hookData.section === 'body' &&
        hookData.column.index === 5 &&
        String(hookData.cell.raw).startsWith('BREACH')
      ) {
        hookData.cell.styles.textColor = [185, 28, 28];
        hookData.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: 14, right: 14 },
  });

  const slug = workload.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
  doc.save(`cloudwise-${slug || 'report'}.pdf`);
}
