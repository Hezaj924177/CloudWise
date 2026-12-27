import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateEstimate } from '../src/calculations/costCalculator';
import {
  calculateInstancesNeeded,
  simulateElasticity,
} from '../src/calculations/elasticitySimulator';
import { WORKLOAD_TEMPLATES } from '../src/calculations/workloadTemplates';
import { RATE_CARD, SYSTEM_PARAMETERS } from '../src/config/cloudConfig';
import { workloadSchema } from '../src/lib/validation';
import type { WorkloadInputData } from '../src/types/cloudwise';

function makeWorkload(overrides: Partial<WorkloadInputData> = {}): WorkloadInputData {
  return {
    name: 'Test Workload',
    workloadType: 'Custom Workload',
    users: 100,
    trafficCurve: Array(24).fill(50),
    storageGb: 100,
    dataOutGb: 100,
    osControlRequired: false,
    dataOnCampus: false,
    sharedConsortium: false,
    ...overrides,
  };
}

test('System parameters match Problem 2 specification', () => {
  assert.equal(SYSTEM_PARAMETERS.targetUtilisation, 0.7);
  assert.equal(SYSTEM_PARAMETERS.minInstances, 1);
  assert.equal(SYSTEM_PARAMETERS.scaleUpDelayHours, 1);
  assert.equal(SYSTEM_PARAMETERS.daysPerMonth, 30);
  assert.equal(SYSTEM_PARAMETERS.hoursPerMonth, 720);
});

test('Zero traffic still maintains minimum 1 instance', () => {
  assert.equal(calculateInstancesNeeded(0, 100), 1);
  const est = calculateEstimate(makeWorkload({ trafficCurve: Array(24).fill(0) }));
  assert.equal(est.elasticity.peakInstances, 1);
  assert.ok(est.elasticity.hourly.every((h) => h.neededInstances === 1));
  assert.equal(est.elasticity.slaBreachCount, 0);
});

test('70% target utilisation boundary calculations avoid floating-point errors', () => {
  // Small VM: 100 * 0.7 = 70 req/s effective
  assert.equal(calculateInstancesNeeded(70, 100), 1);
  assert.equal(calculateInstancesNeeded(70.01, 100), 2);
  assert.equal(calculateInstancesNeeded(140, 100), 2);
  // Medium VM: 200 * 0.7 = 140 req/s effective
  assert.equal(calculateInstancesNeeded(140, 200), 1);
  assert.equal(calculateInstancesNeeded(141, 200), 2);
  // Large VM: 400 * 0.7 = 280 req/s effective
  assert.equal(calculateInstancesNeeded(280, 400), 1);
  assert.equal(calculateInstancesNeeded(281, 400), 2);
  // PaaS: 150 * 0.7 = 105 req/s effective
  assert.equal(calculateInstancesNeeded(105, 150), 1);
  assert.equal(calculateInstancesNeeded(106, 150), 2);
});

test('1-hour scale-up delay creates SLA breach on sudden spike and recovers next hour', () => {
  const curve = [
    50, 50, 50, 50, 50, 50, 50, 50,
    50, 50, 250, 250, 50, 50, 50, 50,
    50, 50, 50, 50, 50, 50, 50, 50,
  ];
  // Small VM effective cap = 70 req/s -> hour 10 jumps from 1 VM to ceil(250/70)=4 VMs
  const sim = simulateElasticity(curve, 100, 4, 'small', 'IaaS VM Small');
  assert.equal(sim.slaBreachCount, 1);
  assert.equal(sim.slaBreachHours[0].hour, 10);
  assert.equal(sim.slaBreachHours[0].neededInstances, 4);
  assert.equal(sim.slaBreachHours[0].activeInstances, 1);
  assert.equal(sim.slaBreachHours[0].deficitInstances, 3);
  // Hour 11 has caught up
  assert.equal(sim.hourly[11].activeInstances, 4);
  assert.equal(sim.hourly[11].isSlaBreach, false);
  // Hour 12 scales down immediately
  assert.equal(sim.hourly[12].neededInstances, 1);
  assert.equal(sim.hourly[12].activeInstances, 1);
});

test('Minimum 1 user makes SaaS very cheap and recommended', () => {
  const est = calculateEstimate(
    makeWorkload({
      users: 1,
      storageGb: 10,
      dataOutGb: 10,
      trafficCurve: Array(24).fill(5),
    })
  );
  const saas = est.costOptions.find((o) => o.key === 'saas')!;
  assert.equal(saas.computeInr, 150);
  assert.equal(saas.storageInr, 20);
  assert.equal(saas.transferInr, 50);
  assert.equal(saas.totalMonthlyInr, 220);
  assert.equal(est.recommendation.serviceModel, 'SaaS');
  assert.equal(est.recommendation.deploymentModel, 'Public');
});

test('Reserved IaaS applies 40% discount across all 720 hours', () => {
  const curve = Array(24).fill(140); // 2 Small VMs (or 1 Medium VM) needed all day
  const est = calculateEstimate(makeWorkload({ trafficCurve: curve, storageGb: 0, dataOutGb: 0 }));
  const reserved = est.costOptions.find((o) => o.key === 'iaas_reserved')!;
  // Small: 2 VMs * 720h * (4 * 0.6) = 3456; Medium: 1 VM * 720h * (8 * 0.6) = 3456
  assert.equal(reserved.computeInr, 3456);
});

test('On-premise monthly cost equals (240000/36 + 3000) per server plus storage & transfer', () => {
  const curve = Array(24).fill(500); // > 280 req/s -> 2 servers needed
  const est = calculateEstimate(makeWorkload({ trafficCurve: curve, storageGb: 100, dataOutGb: 200 }));
  const onPrem = est.costOptions.find((o) => o.key === 'on_premise')!;
  const expectedCompute = 2 * (RATE_CARD.onPremise.oneTimeCostInr / 36 + 3000);
  assert.equal(onPrem.meta?.serversRequired, 2);
  assert.ok(Math.abs(onPrem.computeInr - expectedCompute) < 0.05);
  assert.equal(onPrem.storageInr, 200);
  assert.equal(onPrem.transferInr, 1000);
});

test('OS-level control forces IaaS recommendation', () => {
  const est = calculateEstimate(makeWorkload({ osControlRequired: true, users: 5 }));
  assert.equal(est.recommendation.serviceModel, 'IaaS');
  assert.equal(est.recommendation.serviceRuleId, 'S1');
});

test('Data on campus forces Private or Hybrid (never Public)', () => {
  const steady = calculateEstimate(
    makeWorkload({ dataOnCampus: true, trafficCurve: Array(24).fill(100) })
  );
  assert.equal(steady.recommendation.deploymentModel, 'Private');

  const spiky = calculateEstimate(
    makeWorkload({
      dataOnCampus: true,
      trafficCurve: [
        ...Array(18).fill(10),
        400, 500, 450, 200, 20, 10,
      ],
    })
  );
  assert.equal(spiky.recommendation.deploymentModel, 'Hybrid');
});

test('Large storage and transfer costs are computed separately and accurately', () => {
  const est = calculateEstimate(makeWorkload({ storageGb: 10000, dataOutGb: 5000 }));
  assert.equal(est.storageCostInr, 20000);
  assert.equal(est.transferCostInr, 25000);
  for (const opt of est.costOptions) {
    assert.equal(opt.storageInr, 20000);
    assert.equal(opt.transferInr, 25000);
    assert.ok(Math.abs(opt.totalMonthlyInr - (opt.computeInr + 45000)) < 0.02);
  }
});

test('Mixed plan is always <= both pure On-Demand and pure Reserved for each VM tier', () => {
  for (const tpl of WORKLOAD_TEMPLATES) {
    const est = calculateEstimate(tpl.workload);
    for (const vm of est.vmComparisons) {
      assert.ok(vm.mixed.totalComputeInr <= vm.onDemandComputeInr + 0.01);
      assert.ok(vm.mixed.totalComputeInr <= vm.reservedComputeInr + 0.01);
    }
  }
});

test('Validation rejects invalid inputs', () => {
  const badUsers = workloadSchema.safeParse(makeWorkload({ users: 0 }));
  assert.equal(badUsers.success, false);

  const badCurveLen = workloadSchema.safeParse(makeWorkload({ trafficCurve: [10, 20, 30] }));
  assert.equal(badCurveLen.success, false);

  const negTraffic = workloadSchema.safeParse(
    makeWorkload({ trafficCurve: [-5, ...Array(23).fill(10)] })
  );
  assert.equal(negTraffic.success, false);
});

test('High traffic curve scales smoothly and triggers break-even month', () => {
  const est = calculateEstimate(
    makeWorkload({ trafficCurve: Array(24).fill(2000), users: 500 })
  );
  assert.ok(est.elasticity.peakInstances > 1);
  assert.ok(est.breakEven.breakEvenMonths.vsOnDemandIaas !== null);
  assert.ok((est.breakEven.breakEvenMonths.vsOnDemandIaas ?? 0) > 0);
});
