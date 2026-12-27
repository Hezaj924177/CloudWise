import { RATE_CARD } from '@/config/cloudConfig';
import type {
  DeploymentModel,
  RecommendationOutput,
  RecommendationRule,
  ServiceModel,
  WorkloadInputData,
  WorkloadSummaryStats,
} from '@/types/cloudwise';

/**
 * Complete, transparent rule catalog rendered directly on /how-we-decide.
 * Rules are evaluated strictly top-to-bottom (first match wins per category).
 */
export const SERVICE_MODEL_RULES: RecommendationRule[] = [
  {
    id: 'S1',
    category: 'service',
    condition: 'OS-level control is required (custom kernel, drivers, root SSH, or legacy OS software)',
    result: 'IaaS',
    rationale: 'Only IaaS gives full access to the guest operating system and root privileges.',
  },
  {
    id: 'S2',
    category: 'service',
    condition: 'Data must stay on campus (strict institutional residency or local LAN access)',
    result: 'IaaS',
    rationale: 'Self-managed VMs or physical servers keep storage, identity, and network rules inside campus walls.',
  },
  {
    id: 'S3',
    category: 'service',
    condition: 'SaaS is the cheapest cloud option (and no OS control or campus residency is required)',
    result: 'SaaS',
    rationale: 'For smaller teams, a ready-to-use per-user subscription eliminates server ops and lowers monthly spend.',
  },
  {
    id: 'S4',
    category: 'service',
    condition: 'Traffic is spiky (peak-to-average ratio ≥ 2.5×)',
    result: 'PaaS',
    rationale: 'Managed platform scaling handles bursts one instance at a time without VM patching or OS maintenance.',
  },
  {
    id: 'S5',
    category: 'service',
    condition: 'PaaS total monthly cost is ≤ 1.15× the best on-demand IaaS cost',
    result: 'PaaS',
    rationale: 'When PaaS is cheaper or within 15% of raw VMs, saved DevOps effort outweighs the modest premium.',
  },
  {
    id: 'S6',
    category: 'service',
    condition: 'All other steady, high-throughput workloads',
    result: 'IaaS',
    rationale: 'Dedicated VM sizing combined with Reserved or Mixed plans gives the lowest raw compute cost.',
  },
];

export const DEPLOYMENT_MODEL_RULES: RecommendationRule[] = [
  {
    id: 'D1',
    category: 'deployment',
    condition: 'Data must stay on campus AND traffic is spiky (peak-to-average ≥ 2.5×)',
    result: 'Hybrid',
    rationale: 'Keep sensitive data on campus while bursting stateless peak traffic to public cloud capacity.',
  },
  {
    id: 'D2',
    category: 'deployment',
    condition: 'Data must stay on campus AND workload is shared across partner institutions',
    result: 'Community',
    rationale: 'A shared private cloud operated by participating organizations satisfies residency and collaboration.',
  },
  {
    id: 'D3',
    category: 'deployment',
    condition: 'Data must stay on campus (steady or moderate workload)',
    result: 'Private',
    rationale: 'Dedicated campus-hosted infrastructure enforces strict institutional control and data residency.',
  },
  {
    id: 'D4',
    category: 'deployment',
    condition: 'Shared across multiple organizations with common security/compliance needs (consortium)',
    result: 'Community',
    rationale: 'Community cloud pools infrastructure costs and governance among organizations with shared goals.',
  },
  {
    id: 'D5',
    category: 'deployment',
    condition: 'Large predictable base load (storage ≥ 5,000 GB OR users ≥ 1,000 with ratio < 1.5×)',
    result: 'Hybrid',
    rationale: 'Steady core load runs cheaply on dedicated/private servers while public cloud absorbs bursts and egress.',
  },
  {
    id: 'D6',
    category: 'deployment',
    condition: 'Default for startups with no campus residency requirement',
    result: 'Public',
    rationale: 'Zero upfront CapEx, pay-as-you-go billing, and instant elasticity let startups ship fastest.',
  },
];

function fmtInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export interface RecommendationContext {
  workload: WorkloadInputData;
  stats: WorkloadSummaryStats;
  iaasOnDemandMonthlyInr: number;
  iaasReservedMonthlyInr: number;
  paasMonthlyInr: number;
  saasMonthlyInr: number;
  onPremiseMonthlyInr: number;
}

export function evaluateRecommendation(ctx: RecommendationContext): RecommendationOutput {
  const {
    workload,
    stats,
    iaasOnDemandMonthlyInr,
    iaasReservedMonthlyInr,
    paasMonthlyInr,
    saasMonthlyInr,
    onPremiseMonthlyInr,
  } = ctx;

  const isSpiky = stats.peakToAvgRatio >= 2.5;
  const bestIaas = Math.min(iaasOnDemandMonthlyInr, iaasReservedMonthlyInr);

  const signals: string[] = [
    `Workload type: ${workload.workloadType}`,
    `Peak-to-average ratio: ${stats.peakToAvgRatio.toFixed(2)}× (${isSpiky ? 'spiky' : 'steady'})`,
    `Users: ${workload.users.toLocaleString('en-IN')}`,
    `OS-level control: ${workload.osControlRequired ? 'Yes' : 'No'}`,
    `Data on campus: ${workload.dataOnCampus ? 'Yes' : 'No'}`,
  ];
  if (workload.sharedConsortium) {
    signals.push('Shared consortium: Yes');
  }

  // Evaluate Service Model (S1 -> S6)
  let serviceModel: ServiceModel;
  let serviceRule: RecommendationRule;
  let serviceReason: string;
  let serviceAlternative: string;

  if (workload.osControlRequired) {
    serviceModel = 'IaaS';
    serviceRule = SERVICE_MODEL_RULES[0];
    serviceReason = `Because OS-level control is required, IaaS gives full root and OS access. On-demand IaaS costs ${fmtInr(iaasOnDemandMonthlyInr)}/mo compared to ${fmtInr(paasMonthlyInr)}/mo on PaaS.`;
    serviceAlternative = 'If custom OS packages are containerized later, PaaS can reduce operational overhead.';
  } else if (workload.dataOnCampus) {
    serviceModel = 'IaaS';
    serviceRule = SERVICE_MODEL_RULES[1];
    serviceReason = `Since data must remain on campus, self-managed VMs/servers (IaaS) keep storage and networking inside institutional boundaries (compare ${fmtInr(onPremiseMonthlyInr)}/mo amortized on-prem vs ${fmtInr(iaasOnDemandMonthlyInr)}/mo IaaS).`;
    serviceAlternative = 'You can run an internal PaaS layer on top of private VMs to simplify app deployments.';
  } else if (
    saasMonthlyInr <= paasMonthlyInr &&
    saasMonthlyInr <= iaasOnDemandMonthlyInr &&
    saasMonthlyInr <= iaasReservedMonthlyInr
  ) {
    serviceModel = 'SaaS';
    serviceRule = SERVICE_MODEL_RULES[2];
    serviceReason = `With ${workload.users.toLocaleString('en-IN')} user${workload.users === 1 ? '' : 's'}, SaaS is the cheapest cloud model at ${fmtInr(saasMonthlyInr)}/mo (vs ${fmtInr(paasMonthlyInr)}/mo PaaS and ${fmtInr(bestIaas)}/mo best IaaS) with zero maintenance.`;
    serviceAlternative = `As headcount grows, check when (${workload.users} × ₹${RATE_CARD.saas.monthlyPerUserInr}) overtakes elastic PaaS.`;
  } else if (isSpiky) {
    serviceModel = 'PaaS';
    serviceRule = SERVICE_MODEL_RULES[3];
    serviceReason = `Traffic spikes ${stats.peakToAvgRatio.toFixed(2)}× above average (peak ${stats.peakRps} req/s). PaaS scales one instance at a time (${fmtInr(paasMonthlyInr)}/mo) without OS patching or VM upkeep.`;
    serviceAlternative = 'For lower raw compute spend on a predictable base load, compare the Mixed IaaS plan.';
  } else if (paasMonthlyInr <= iaasOnDemandMonthlyInr * 1.15) {
    serviceModel = 'PaaS';
    serviceRule = SERVICE_MODEL_RULES[4];
    serviceReason = `PaaS (${fmtInr(paasMonthlyInr)}/mo) is within 15% of on-demand IaaS (${fmtInr(iaasOnDemandMonthlyInr)}/mo) and no OS control is needed, letting your startup ship faster with managed infrastructure.`;
    serviceAlternative = `If load stays flat year-round, Reserved IaaS (${fmtInr(iaasReservedMonthlyInr)}/mo) saves 40% on compute.`;
  } else {
    serviceModel = 'IaaS';
    serviceRule = SERVICE_MODEL_RULES[5];
    serviceReason = `For steady high-throughput traffic (${stats.avgRps.toFixed(0)} req/s avg), dedicated IaaS VMs (${fmtInr(iaasOnDemandMonthlyInr)}/mo on-demand, ${fmtInr(iaasReservedMonthlyInr)}/mo reserved) beat PaaS (${fmtInr(paasMonthlyInr)}/mo).`;
    serviceAlternative = 'Pick PaaS only if saving engineering/Ops time justifies the monthly cost delta.';
  }

  // Evaluate Deployment Model (D1 -> D6)
  let deploymentModel: DeploymentModel;
  let deploymentRule: RecommendationRule;
  let deploymentReason: string;
  let deploymentAlternative: string;

  if (workload.dataOnCampus && isSpiky) {
    deploymentModel = 'Hybrid';
    deploymentRule = DEPLOYMENT_MODEL_RULES[0];
    deploymentReason = `Campus residency is mandatory while traffic surges ${stats.peakToAvgRatio.toFixed(2)}× at peak. Hybrid keeps sensitive databases on-campus and bursts stateless compute to public cloud.`;
    deploymentAlternative = 'Pure Private cloud is simpler to network, but requires buying on-prem capacity for the peak hour.';
  } else if (workload.dataOnCampus && workload.sharedConsortium) {
    deploymentModel = 'Community';
    deploymentRule = DEPLOYMENT_MODEL_RULES[1];
    deploymentReason = 'Data must stay inside trusted institutional boundaries while being shared across partner organizations — a Community cloud fits both rules.';
    deploymentAlternative = 'Separate Private clouds per college linked via federated APIs if joint governance is difficult.';
  } else if (workload.dataOnCampus) {
    deploymentModel = 'Private';
    deploymentRule = DEPLOYMENT_MODEL_RULES[2];
    deploymentReason = `Data must stay on campus and traffic is steady (${stats.peakToAvgRatio.toFixed(2)}× ratio), making a dedicated Private cloud (or campus servers) ideal for compliance.`;
    deploymentAlternative = 'Add Hybrid bursting later if exam or admission rushes push past server capacity.';
  } else if (workload.sharedConsortium) {
    deploymentModel = 'Community';
    deploymentRule = DEPLOYMENT_MODEL_RULES[3];
    deploymentReason = 'Multiple partner organizations share this workload under common academic/compliance rules, so Community cloud splits cost and governance fairly.';
    deploymentAlternative = 'Public cloud with tenant isolation if each partner needs independent rapid scaling.';
  } else if (
    workload.storageGb >= 5000 ||
    (workload.users >= 1000 && stats.peakToAvgRatio < 1.5)
  ) {
    deploymentModel = 'Hybrid';
    deploymentRule = DEPLOYMENT_MODEL_RULES[4];
    deploymentReason = `Large steady footprint (${workload.users.toLocaleString('en-IN')} users, ${workload.storageGb.toLocaleString('en-IN')} GB storage, ${stats.peakToAvgRatio.toFixed(2)}× ratio) suits a predictable private core plus public elasticity.`;
    deploymentAlternative = 'Public cloud with Reserved IaaS avoids buying and maintaining physical servers.';
  } else {
    deploymentModel = 'Public';
    deploymentRule = DEPLOYMENT_MODEL_RULES[5];
    deploymentReason = `No campus residency is required, so Public cloud delivers true pay-as-you-go economics, zero upfront CapEx (${fmtInr(RATE_CARD.onPremise.oneTimeCostInr)}/server avoided), and instant elasticity.`;
    deploymentAlternative = 'Revisit Private/Hybrid once the break-even chart shows long-term hardware savings.';
  }

  return {
    serviceModel,
    serviceRuleId: serviceRule.id,
    serviceReason,
    serviceAlternative,
    deploymentModel,
    deploymentRuleId: deploymentRule.id,
    deploymentReason,
    deploymentAlternative,
    signals,
    triggeredRules: [serviceRule, deploymentRule],
  };
}
