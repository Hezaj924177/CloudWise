import { RATE_CARD, SYSTEM_PARAMETERS, type VmTierConfig } from '@/config/cloudConfig';
import type {
  CostBreakdownItem,
  EstimateResult,
  VmSizeComparison,
  WorkloadInputData,
  WorkloadSummaryStats,
} from '@/types/cloudwise';
import { buildBreakEvenAnalysis } from './breakEvenAnalyzer';
import {
  calculateInstancesNeeded,
  formatHour,
  round2,
  simulateElasticity,
} from './elasticitySimulator';
import { evaluateRecommendation } from './recommendationEngine';

export function computeWorkloadStats(trafficCurve: number[]): WorkloadSummaryStats {
  let peakRps = 0;
  let peakHour = 0;
  let minRps = Infinity;
  let sumRps = 0;

  trafficCurve.forEach((rps, hour) => {
    if (rps > peakRps) {
      peakRps = rps;
      peakHour = hour;
    }
    if (rps < minRps) {
      minRps = rps;
    }
    sumRps += rps;
  });

  const avgRps = sumRps / SYSTEM_PARAMETERS.hoursPerDay;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;
  const totalDailyRequests = Math.round(sumRps * 3600);

  return {
    peakRps: round2(peakRps),
    peakHourLabel: formatHour(peakHour),
    avgRps: round2(avgRps),
    minRps: round2(minRps === Infinity ? 0 : minRps),
    peakToAvgRatio: round2(peakToAvgRatio),
    totalDailyRequests,
  };
}

/**
 * Evaluates a single IaaS VM tier across:
 * 1. On-Demand elastic billing
 * 2. Reserved (40% off × 720 hours sized for peak)
 * 3. Mixed Plan (Bonus): brute-force searches every integer reserved count r in [0..peak]
 *    and pairs it with on-demand instances for peak hours to guarantee the global minimum.
 */
export function evaluateVmTier(trafficCurve: number[], vm: VmTierConfig): VmSizeComparison {
  const effectiveCapacityRps = round2(vm.capacityRps * SYSTEM_PARAMETERS.targetUtilisation);
  const needed = trafficCurve.map((rps) => calculateInstancesNeeded(rps, vm.capacityRps));
  const peakInstances = Math.max(...needed);
  const dailyElasticInstanceHours = needed.reduce((sum, n) => sum + n, 0);
  const dailyFixedInstanceHours = peakInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const reservedHourlyRateInr = round2(
    vm.hourlyRateInr * (1 - RATE_CARD.reservedIaasDiscount)
  );

  const onDemandComputeInr = round2(
    dailyElasticInstanceHours * SYSTEM_PARAMETERS.daysPerMonth * vm.hourlyRateInr
  );
  const fixedPeakComputeInr = round2(
    dailyFixedInstanceHours * SYSTEM_PARAMETERS.daysPerMonth * vm.hourlyRateInr
  );
  const reservedComputeInr = round2(
    peakInstances * SYSTEM_PARAMETERS.hoursPerMonth * reservedHourlyRateInr
  );

  let bestReservedCount = 0;
  let bestMixedReservedCompute = 0;
  let bestMixedOnDemandCompute = onDemandComputeInr;
  let bestMixedTotal = onDemandComputeInr;

  for (let r = 0; r <= peakInstances; r++) {
    const rCompute = r * SYSTEM_PARAMETERS.hoursPerMonth * reservedHourlyRateInr;
    const odHoursPerDay = needed.reduce((sum, n) => sum + Math.max(0, n - r), 0);
    const odCompute = odHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth * vm.hourlyRateInr;
    const total = rCompute + odCompute;

    if (total < bestMixedTotal - 1e-6) {
      bestMixedTotal = total;
      bestReservedCount = r;
      bestMixedReservedCompute = rCompute;
      bestMixedOnDemandCompute = odCompute;
    }
  }

  return {
    vmId: vm.id,
    vmName: vm.name,
    specs: `${vm.vcpu} vCPU, ${vm.ramGb} GB`,
    capacityRps: vm.capacityRps,
    effectiveCapacityRps,
    hourlyRateInr: vm.hourlyRateInr,
    reservedHourlyRateInr,
    peakInstances,
    dailyElasticInstanceHours,
    dailyFixedInstanceHours,
    onDemandComputeInr,
    fixedPeakComputeInr,
    reservedComputeInr,
    mixed: {
      reservedCount: bestReservedCount,
      reservedComputeInr: round2(bestMixedReservedCompute),
      onDemandComputeInr: round2(bestMixedOnDemandCompute),
      totalComputeInr: round2(bestMixedTotal),
      savingsVsOnDemandInr: round2(onDemandComputeInr - bestMixedTotal),
      savingsVsReservedInr: round2(reservedComputeInr - bestMixedTotal),
    },
  };
}

/**
 * Primary CloudWise estimation pipeline.
 * Consumed by UI previews, REST API (/api/estimate), scenario persistence, and unit tests.
 */
export function calculateEstimate(workload: WorkloadInputData): EstimateResult {
  const stats = computeWorkloadStats(workload.trafficCurve);

  // Storage & Data Transfer Out (shared across all options for apples-to-apples comparison)
  const storageCostInr = round2(workload.storageGb * RATE_CARD.storagePerGbMonthInr);
  const transferCostInr = round2(workload.dataOutGb * RATE_CARD.dataTransferOutPerGbInr);

  // Evaluate all 3 IaaS VM tiers (Small, Medium, Large)
  const vmComparisons = RATE_CARD.iaasVms.map((vm) => evaluateVmTier(workload.trafficCurve, vm));

  const bestOnDemandVm = vmComparisons.reduce((best, curr) =>
    curr.onDemandComputeInr < best.onDemandComputeInr ? curr : best
  );
  const bestReservedVm = vmComparisons.reduce((best, curr) =>
    curr.reservedComputeInr < best.reservedComputeInr ? curr : best
  );
  const mixedPlanBest = vmComparisons.reduce((best, curr) =>
    curr.mixed.totalComputeInr < best.mixed.totalComputeInr ? curr : best
  );

  // PaaS simulation (150 req/s per instance, ₹6/hr)
  const paasElasticity = simulateElasticity(
    workload.trafficCurve,
    RATE_CARD.paas.capacityRps,
    RATE_CARD.paas.hourlyRateInr,
    'small',
    RATE_CARD.paas.name
  );
  const paasComputeInr = paasElasticity.monthlyElasticComputeInr;

  // SaaS subscription (₹150 × users)
  const saasComputeInr = round2(workload.users * RATE_CARD.saas.monthlyPerUserInr);

  // On-Premise (= VM Large capacity 400 req/s, ₹2,40,000 / 36 + ₹3,000 per server)
  const serversRequired = calculateInstancesNeeded(
    stats.peakRps,
    RATE_CARD.onPremise.capacityRps
  );
  const monthlyAmortizedCapexInr = round2(
    (serversRequired * RATE_CARD.onPremise.oneTimeCostInr) /
      RATE_CARD.onPremise.amortizationMonths
  );
  const monthlyPowerAndUpkeepInr = round2(
    serversRequired * RATE_CARD.onPremise.monthlyPowerAndUpkeepInr
  );
  const onPremComputeInr = round2(monthlyAmortizedCapexInr + monthlyPowerAndUpkeepInr);

  const rawOptions: Omit<CostBreakdownItem, 'isCheapest'>[] = [
    {
      key: 'iaas_on_demand',
      label: `On-Demand IaaS (${bestOnDemandVm.vmName})`,
      shortLabel: 'On-Demand IaaS',
      serviceModel: 'IaaS',
      computeInr: bestOnDemandVm.onDemandComputeInr,
      storageInr: storageCostInr,
      transferInr: transferCostInr,
      totalMonthlyInr: round2(bestOnDemandVm.onDemandComputeInr + storageCostInr + transferCostInr),
      notes: `Elastic hourly billing on ${bestOnDemandVm.specs} at ₹${bestOnDemandVm.hourlyRateInr}/hr (peak ${bestOnDemandVm.peakInstances} VM${bestOnDemandVm.peakInstances > 1 ? 's' : ''}).`,
      formulaSummary: `${bestOnDemandVm.dailyElasticInstanceHours} inst-hrs/day × 30 days × ₹${bestOnDemandVm.hourlyRateInr}/hr`,
      meta: {
        vmSize: bestOnDemandVm.vmId,
        vmName: bestOnDemandVm.vmName,
        peakInstances: bestOnDemandVm.peakInstances,
        monthlyInstanceHours:
          bestOnDemandVm.dailyElasticInstanceHours * SYSTEM_PARAMETERS.daysPerMonth,
      },
    },
    {
      key: 'iaas_reserved',
      label: `Reserved IaaS (${bestReservedVm.vmName})`,
      shortLabel: 'Reserved IaaS',
      serviceModel: 'IaaS',
      computeInr: bestReservedVm.reservedComputeInr,
      storageInr: storageCostInr,
      transferInr: transferCostInr,
      totalMonthlyInr: round2(bestReservedVm.reservedComputeInr + storageCostInr + transferCostInr),
      notes: `40% off × 720 hrs/mo for ${bestReservedVm.peakInstances} VM${bestReservedVm.peakInstances > 1 ? 's' : ''} sized to peak traffic.`,
      formulaSummary: `${bestReservedVm.peakInstances} VMs × 720 hrs × ₹${bestReservedVm.reservedHourlyRateInr}/hr (40% off)`,
      meta: {
        vmSize: bestReservedVm.vmId,
        vmName: bestReservedVm.vmName,
        peakInstances: bestReservedVm.peakInstances,
        reservedInstances: bestReservedVm.peakInstances,
        monthlyInstanceHours: bestReservedVm.peakInstances * SYSTEM_PARAMETERS.hoursPerMonth,
      },
    },
    {
      key: 'iaas_mixed',
      label: `Mixed IaaS Plan (${mixedPlanBest.vmName})`,
      shortLabel: 'Mixed IaaS',
      serviceModel: 'IaaS',
      computeInr: mixedPlanBest.mixed.totalComputeInr,
      storageInr: storageCostInr,
      transferInr: transferCostInr,
      totalMonthlyInr: round2(mixedPlanBest.mixed.totalComputeInr + storageCostInr + transferCostInr),
      notes: `Bonus optimizer: ${mixedPlanBest.mixed.reservedCount} reserved base + on-demand peak overflow.`,
      formulaSummary: `${mixedPlanBest.mixed.reservedCount} reserved base (720h, 40% off) + elastic on-demand peaks`,
      meta: {
        vmSize: mixedPlanBest.vmId,
        vmName: mixedPlanBest.vmName,
        peakInstances: mixedPlanBest.peakInstances,
        reservedInstances: mixedPlanBest.mixed.reservedCount,
      },
    },
    {
      key: 'paas',
      label: 'PaaS App Instances',
      shortLabel: 'PaaS',
      serviceModel: 'PaaS',
      computeInr: paasComputeInr,
      storageInr: storageCostInr,
      transferInr: transferCostInr,
      totalMonthlyInr: round2(paasComputeInr + storageCostInr + transferCostInr),
      notes: `₹${RATE_CARD.paas.hourlyRateInr}/hr per instance (${RATE_CARD.paas.capacityRps} req/s capacity, scales one at a time).`,
      formulaSummary: `${paasElasticity.totalElasticInstanceHoursPerDay} inst-hrs/day × 30 days × ₹${RATE_CARD.paas.hourlyRateInr}/hr`,
      meta: {
        peakInstances: paasElasticity.peakInstances,
        monthlyInstanceHours:
          paasElasticity.totalElasticInstanceHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth,
      },
    },
    {
      key: 'saas',
      label: 'SaaS Subscription',
      shortLabel: 'SaaS',
      serviceModel: 'SaaS',
      computeInr: saasComputeInr,
      storageInr: storageCostInr,
      transferInr: transferCostInr,
      totalMonthlyInr: round2(saasComputeInr + storageCostInr + transferCostInr),
      notes: `₹${RATE_CARD.saas.monthlyPerUserInr}/user/mo × ${workload.users.toLocaleString('en-IN')} users (unlimited req/s).`,
      formulaSummary: `${workload.users.toLocaleString('en-IN')} users × ₹${RATE_CARD.saas.monthlyPerUserInr}/user/mo`,
    },
    {
      key: 'on_premise',
      label: `On-Premise (${serversRequired} Server${serversRequired > 1 ? 's' : ''})`,
      shortLabel: 'On-Premise',
      serviceModel: 'On-Premise',
      computeInr: onPremComputeInr,
      storageInr: storageCostInr,
      transferInr: transferCostInr,
      totalMonthlyInr: round2(onPremComputeInr + storageCostInr + transferCostInr),
      notes: `₹${monthlyAmortizedCapexInr.toLocaleString('en-IN')}/mo amortized (36 mo) + ₹${monthlyPowerAndUpkeepInr.toLocaleString('en-IN')}/mo power & upkeep.`,
      formulaSummary: `${serversRequired} × (₹2,40,000 ÷ 36 + ₹3,000)`,
      meta: {
        serversRequired,
        oneTimeCapexInr: serversRequired * RATE_CARD.onPremise.oneTimeCostInr,
        monthlyAmortizedCapexInr,
        monthlyPowerAndUpkeepInr,
      },
    },
  ];

  const cheapestRaw = rawOptions.reduce((best, curr) =>
    curr.totalMonthlyInr < best.totalMonthlyInr ? curr : best
  );
  const mostExpensiveRaw = rawOptions.reduce((worst, curr) =>
    curr.totalMonthlyInr > worst.totalMonthlyInr ? curr : worst
  );

  const costOptions: CostBreakdownItem[] = rawOptions.map((opt) => ({
    ...opt,
    isCheapest: opt.key === cheapestRaw.key,
  }));

  const savingsVsMostExpensiveInr = round2(
    mostExpensiveRaw.totalMonthlyInr - cheapestRaw.totalMonthlyInr
  );

  // Elasticity simulator on optimal On-Demand IaaS VM tier
  const elasticity = simulateElasticity(
    workload.trafficCurve,
    bestOnDemandVm.capacityRps,
    bestOnDemandVm.hourlyRateInr,
    bestOnDemandVm.vmId,
    bestOnDemandVm.vmName
  );

  // Bonus: On-Premise vs Cloud Break-Even Analysis (0..48 months)
  const breakEven = buildBreakEvenAnalysis({
    serversRequired,
    storageCostInr,
    transferCostInr,
    onDemandIaasTotal: costOptions[0].totalMonthlyInr,
    reservedIaasTotal: costOptions[1].totalMonthlyInr,
    mixedIaasTotal: costOptions[2].totalMonthlyInr,
    paasTotal: costOptions[3].totalMonthlyInr,
    saasTotal: costOptions[4].totalMonthlyInr,
  });

  // Rule-based Recommendation Engine
  const recommendation = evaluateRecommendation({
    workload,
    stats,
    iaasOnDemandMonthlyInr: costOptions[0].totalMonthlyInr,
    iaasReservedMonthlyInr: costOptions[1].totalMonthlyInr,
    paasMonthlyInr: costOptions[3].totalMonthlyInr,
    saasMonthlyInr: costOptions[4].totalMonthlyInr,
    onPremiseMonthlyInr: costOptions[5].totalMonthlyInr,
  });

  return {
    parameters: {
      targetUtilisation: SYSTEM_PARAMETERS.targetUtilisation,
      minInstances: SYSTEM_PARAMETERS.minInstances,
      scaleUpDelayHours: SYSTEM_PARAMETERS.scaleUpDelayHours,
      hoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth,
      daysPerMonth: SYSTEM_PARAMETERS.daysPerMonth,
    },
    workload,
    stats,
    storageCostInr,
    transferCostInr,
    costOptions,
    cheapestOptionKey: cheapestRaw.key,
    mostExpensiveOptionKey: mostExpensiveRaw.key,
    savingsVsMostExpensiveInr,
    recommendedIaasSize: bestOnDemandVm.vmId,
    vmComparisons,
    mixedPlanBest,
    elasticity,
    paasElasticity,
    breakEven,
    recommendation,
    generatedAt: new Date().toISOString(),
  };
}
