import { APP_METADATA, RATE_CARD } from '@/config/cloudConfig';
import type { BreakEvenAnalysis, BreakEvenPoint } from '@/types/cloudwise';
import { round2 } from './elasticitySimulator';

/**
 * Computes cumulative 0..48 month TCO for On-Premise vs every cloud option
 * to identify the exact month when on-premise hardware becomes cheaper.
 *
 * On-Premise cumulative(m) = (servers × ₹2,40,000) + m × (servers × ₹3,000 + storage + egress)
 * Cloud cumulative(m)      = m × totalMonthlyCloudCost
 */
export function buildBreakEvenAnalysis(params: {
  serversRequired: number;
  storageCostInr: number;
  transferCostInr: number;
  onDemandIaasTotal: number;
  reservedIaasTotal: number;
  mixedIaasTotal: number;
  paasTotal: number;
  saasTotal: number;
}): BreakEvenAnalysis {
  const {
    serversRequired,
    storageCostInr,
    transferCostInr,
    onDemandIaasTotal,
    reservedIaasTotal,
    mixedIaasTotal,
    paasTotal,
    saasTotal,
  } = params;

  const upfrontCapexInr = serversRequired * RATE_CARD.onPremise.oneTimeCostInr;
  const monthlyOnPremRecurringInr = round2(
    serversRequired * RATE_CARD.onPremise.monthlyPowerAndUpkeepInr +
      storageCostInr +
      transferCostInr
  );

  const findBreakEvenMonth = (monthlyCloudCost: number): number | null => {
    if (monthlyCloudCost <= monthlyOnPremRecurringInr) return null;
    const months = upfrontCapexInr / (monthlyCloudCost - monthlyOnPremRecurringInr);
    return Math.ceil(months);
  };

  const points: BreakEvenPoint[] = [];
  for (let month = 0; month <= APP_METADATA.maxBreakEvenMonths; month++) {
    points.push({
      month,
      monthLabel: `M${month}`,
      onPremiseCumulativeInr: round2(upfrontCapexInr + month * monthlyOnPremRecurringInr),
      onDemandIaasCumulativeInr: round2(month * onDemandIaasTotal),
      reservedIaasCumulativeInr: round2(month * reservedIaasTotal),
      mixedIaasCumulativeInr: round2(month * mixedIaasTotal),
      paasCumulativeInr: round2(month * paasTotal),
      saasCumulativeInr: round2(month * saasTotal),
    });
  }

  return {
    serversRequired,
    upfrontCapexInr,
    monthlyOnPremRecurringInr,
    points,
    breakEvenMonths: {
      vsOnDemandIaas: findBreakEvenMonth(onDemandIaasTotal),
      vsReservedIaas: findBreakEvenMonth(reservedIaasTotal),
      vsMixedIaas: findBreakEvenMonth(mixedIaasTotal),
      vsPaas: findBreakEvenMonth(paasTotal),
      vsSaas: findBreakEvenMonth(saasTotal),
    },
  };
}
