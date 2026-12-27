import { SYSTEM_PARAMETERS } from '@/config/cloudConfig';
import type { ElasticityHourPoint, ElasticitySimulation, VmSizeId } from '@/types/cloudwise';

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Core ABES Hackathon Elasticity Formula (Problem Statement Page 1):
 *
 *   instancesNeeded(h) = max(MIN_INSTANCES, ceil(rps(h) / (capacity * TARGET_UTILISATION)))
 *
 * Floating-point guard `.toFixed(9)` prevents values like 2.0000000000000004
 * from erroneously rounding up to 3.
 */
export function calculateInstancesNeeded(rps: number, instanceCapacityRps: number): number {
  const effectiveCapacity = instanceCapacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  const raw = Number((Math.max(0, rps) / effectiveCapacity).toFixed(9));
  return Math.max(SYSTEM_PARAMETERS.minInstances, Math.ceil(raw));
}

/**
 * Simulates 24-hour elastic scaling with the configured scale-up delay.
 *
 * Rules:
 * - Hour 0 starts warm with `needed[0]` active instances.
 * - Scale-down is immediate (idle instances terminate right away).
 * - Scale-up takes `SYSTEM_PARAMETERS.scaleUpDelayHours` hours: a newly requested
 *   instance becomes available only after that delay expires.
 * - Whenever `activeInstances < neededInstances`, that hour is recorded as an SLA breach.
 */
export function simulateElasticity(
  trafficCurve: number[],
  capacityRps: number,
  hourlyRateInr: number,
  selectedVmId: VmSizeId,
  selectedVmName: string
): ElasticitySimulation {
  const effectiveCapacityRps = round2(capacityRps * SYSTEM_PARAMETERS.targetUtilisation);
  const needed = trafficCurve.map((rps) => calculateInstancesNeeded(rps, capacityRps));
  const peakInstances = Math.max(...needed);
  const delay: number = SYSTEM_PARAMETERS.scaleUpDelayHours;

  const hourly: ElasticityHourPoint[] = needed.map((neededInstances, hour) => {
    let activeInstances: number;

    if (delay === 0 || hour === 0) {
      activeInstances = neededInstances;
    } else {
      const delayedSourceHour = Math.max(0, hour - delay);
      // Scale-down is instant; scale-up is capped by capacity requested `delay` hours ago
      activeInstances = Math.min(neededInstances, needed[delayedSourceHour]);
    }

    const deficitInstances = Math.max(0, neededInstances - activeInstances);
    const isSlaBreach = deficitInstances > 0;
    const servedCapacityRps = round2(activeInstances * effectiveCapacityRps);
    const wastedInstancesFixed = Math.max(0, peakInstances - neededInstances);

    return {
      hour,
      hourLabel: formatHour(hour),
      rps: round2(trafficCurve[hour]),
      neededInstances,
      activeInstances,
      fixedPeakInstances: peakInstances,
      effectiveCapacityPerInstance: effectiveCapacityRps,
      servedCapacityRps,
      isSlaBreach,
      deficitInstances,
      wastedInstancesFixed,
    };
  });

  const totalElasticInstanceHoursPerDay = needed.reduce((acc, n) => acc + n, 0);
  const totalFixedInstanceHoursPerDay = peakInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const overProvisioningWastePct =
    totalFixedInstanceHoursPerDay > 0
      ? round2(
          ((totalFixedInstanceHoursPerDay - totalElasticInstanceHoursPerDay) /
            totalFixedInstanceHoursPerDay) *
            100
        )
      : 0;

  const monthlyElasticComputeInr = round2(
    totalElasticInstanceHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth * hourlyRateInr
  );
  const monthlyFixedPeakComputeInr = round2(
    totalFixedInstanceHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth * hourlyRateInr
  );
  const moneySavedMonthlyInr = round2(monthlyFixedPeakComputeInr - monthlyElasticComputeInr);
  const savingsPct =
    monthlyFixedPeakComputeInr > 0
      ? round2((moneySavedMonthlyInr / monthlyFixedPeakComputeInr) * 100)
      : 0;

  const slaBreachHours = hourly.filter((pt) => pt.isSlaBreach);

  return {
    selectedVmId,
    selectedVmName,
    hourlyRateInr,
    capacityRps,
    effectiveCapacityRps,
    peakInstances,
    totalElasticInstanceHoursPerDay,
    totalFixedInstanceHoursPerDay,
    overProvisioningWastePct,
    monthlyElasticComputeInr,
    monthlyFixedPeakComputeInr,
    moneySavedMonthlyInr,
    savingsPct,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    hourly,
  };
}
