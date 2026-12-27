import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { calculateEstimate } from '@/calculations/costCalculator';
import type { WorkloadType } from '@/config/cloudConfig';
import { getPrisma, isDatabaseConfigured } from '@/database/prisma';
import type {
  BreakEvenAnalysis,
  CostBreakdownItem,
  DashboardSummaryDTO,
  DeploymentModel,
  ElasticityHourPoint,
  SavedScenarioDTO,
  ServiceModel,
  VmSizeComparison,
  VmSizeId,
  WorkloadInputData,
} from '@/types/cloudwise';

type FullScenarioRecord = Prisma.ScenarioGetPayload<{
  include: {
    workload: true;
    recommendation: true;
    costBreakdowns: true;
    simulation: true;
  };
}>;

const OPTION_ORDER = new Map<string, number>([
  ['iaas_on_demand', 0],
  ['iaas_reserved', 1],
  ['iaas_mixed', 2],
  ['paas', 3],
  ['saas', 4],
  ['on_premise', 5],
]);

function mapRecordToDTO(record: FullScenarioRecord): SavedScenarioDTO {
  const workloadRow = record.workload;
  const recRow = record.recommendation;
  const simRow = record.simulation;

  const sortedCosts: CostBreakdownItem[] = [...record.costBreakdowns]
    .sort((a, b) => (OPTION_ORDER.get(a.optionKey) ?? 99) - (OPTION_ORDER.get(b.optionKey) ?? 99))
    .map((row) => ({
      key: row.optionKey as CostBreakdownItem['key'],
      label: row.label,
      shortLabel: row.shortLabel,
      serviceModel: row.serviceModel as CostBreakdownItem['serviceModel'],
      computeInr: row.computeInr,
      storageInr: row.storageInr,
      transferInr: row.transferInr,
      totalMonthlyInr: row.totalMonthlyInr,
      isCheapest: row.isCheapest,
      notes: row.notes,
      formulaSummary: '',
      meta: (row.meta as CostBreakdownItem['meta']) ?? undefined,
    }));

  const cheapest = sortedCosts.find((c) => c.isCheapest) ?? sortedCosts[0];

  return {
    id: record.id,
    name: record.name,
    description: record.description,
    workloadType: record.workloadType,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    workload: {
      name: record.name,
      description: record.description ?? '',
      workloadType: record.workloadType as WorkloadType,
      users: workloadRow?.users ?? 1,
      trafficCurve: (workloadRow?.trafficCurve as number[]) ?? Array(24).fill(0),
      storageGb: workloadRow?.storageGb ?? 0,
      dataOutGb: workloadRow?.dataOutGb ?? 0,
      osControlRequired: workloadRow?.osControlRequired ?? false,
      dataOnCampus: workloadRow?.dataOnCampus ?? false,
      sharedConsortium: workloadRow?.sharedConsortium ?? false,
    },
    recommendation: {
      serviceModel: (recRow?.serviceModel ?? 'PaaS') as ServiceModel,
      deploymentModel: (recRow?.deploymentModel ?? 'Public') as DeploymentModel,
      serviceRuleId: recRow?.serviceRuleId ?? 'S4',
      deploymentRuleId: recRow?.deploymentRuleId ?? 'D6',
      serviceReason: recRow?.serviceReason ?? '',
      deploymentReason: recRow?.deploymentReason ?? '',
      serviceAlternative: recRow?.serviceAlternative ?? '',
      deploymentAlternative: recRow?.deploymentAlternative ?? '',
      signals: (recRow?.signals as string[]) ?? [],
    },
    costBreakdowns: sortedCosts,
    simulation: {
      selectedVmId: (simRow?.selectedVmId ?? 'small') as VmSizeId,
      selectedVmName: simRow?.selectedVmName ?? 'IaaS VM Small',
      peakInstances: simRow?.peakInstances ?? 1,
      overProvisioningWastePct: simRow?.overProvisioningWastePct ?? 0,
      monthlyFixedCostInr: simRow?.monthlyFixedCostInr ?? 0,
      monthlyElasticCostInr: simRow?.monthlyElasticCostInr ?? 0,
      moneySavedMonthlyInr: simRow?.moneySavedMonthlyInr ?? 0,
      savingsPct: simRow?.savingsPct ?? 0,
      slaBreachCount: simRow?.slaBreachCount ?? 0,
      hourlyData: (simRow?.hourlyData as unknown as ElasticityHourPoint[]) ?? [],
      breakEvenJson: simRow?.breakEvenJson as unknown as BreakEvenAnalysis,
      mixedPlanJson: simRow?.mixedPlanJson as unknown as VmSizeComparison,
    },
    cheapestMonthlyCostInr: cheapest?.totalMonthlyInr ?? 0,
  };
}

export function generateScenarioId(): string {
  return crypto.randomBytes(6).toString('base64url');
}

export async function listScenarios(limit = 50): Promise<SavedScenarioDTO[]> {
  const prisma = getPrisma();
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const rows = await prisma.scenario.findMany({
    take: safeLimit,
    orderBy: { createdAt: 'desc' },
    include: {
      workload: true,
      recommendation: true,
      costBreakdowns: true,
      simulation: true,
    },
  });
  return rows.map(mapRecordToDTO);
}

export async function getScenarioById(id: string): Promise<SavedScenarioDTO | null> {
  const prisma = getPrisma();
  const row = await prisma.scenario.findUnique({
    where: { id },
    include: {
      workload: true,
      recommendation: true,
      costBreakdowns: true,
      simulation: true,
    },
  });
  return row ? mapRecordToDTO(row) : null;
}

export async function createScenario(workload: WorkloadInputData): Promise<{
  scenario: SavedScenarioDTO;
  estimate: ReturnType<typeof calculateEstimate>;
}> {
  const prisma = getPrisma();
  const estimate = calculateEstimate(workload);
  const id = generateScenarioId();

  const created = await prisma.scenario.create({
    data: {
      id,
      name: workload.name,
      description: workload.description || null,
      workloadType: workload.workloadType,
      workload: {
        create: {
          users: workload.users,
          trafficCurve: workload.trafficCurve as unknown as Prisma.InputJsonValue,
          storageGb: workload.storageGb,
          dataOutGb: workload.dataOutGb,
          osControlRequired: workload.osControlRequired,
          dataOnCampus: workload.dataOnCampus,
          sharedConsortium: Boolean(workload.sharedConsortium),
        },
      },
      recommendation: {
        create: {
          serviceModel: estimate.recommendation.serviceModel,
          deploymentModel: estimate.recommendation.deploymentModel,
          serviceRuleId: estimate.recommendation.serviceRuleId,
          deploymentRuleId: estimate.recommendation.deploymentRuleId,
          serviceReason: estimate.recommendation.serviceReason,
          deploymentReason: estimate.recommendation.deploymentReason,
          serviceAlternative: estimate.recommendation.serviceAlternative,
          deploymentAlternative: estimate.recommendation.deploymentAlternative,
          signals: estimate.recommendation.signals as unknown as Prisma.InputJsonValue,
        },
      },
      costBreakdowns: {
        create: estimate.costOptions.map((opt) => ({
          optionKey: opt.key,
          label: opt.label,
          shortLabel: opt.shortLabel,
          serviceModel: opt.serviceModel,
          computeInr: opt.computeInr,
          storageInr: opt.storageInr,
          transferInr: opt.transferInr,
          totalMonthlyInr: opt.totalMonthlyInr,
          isCheapest: opt.isCheapest,
          notes: opt.notes,
          meta: (opt.meta ?? {}) as unknown as Prisma.InputJsonValue,
        })),
      },
      simulation: {
        create: {
          selectedVmId: estimate.elasticity.selectedVmId,
          selectedVmName: estimate.elasticity.selectedVmName,
          peakInstances: estimate.elasticity.peakInstances,
          overProvisioningWastePct: estimate.elasticity.overProvisioningWastePct,
          monthlyFixedCostInr: estimate.elasticity.monthlyFixedPeakComputeInr,
          monthlyElasticCostInr: estimate.elasticity.monthlyElasticComputeInr,
          moneySavedMonthlyInr: estimate.elasticity.moneySavedMonthlyInr,
          savingsPct: estimate.elasticity.savingsPct,
          slaBreachCount: estimate.elasticity.slaBreachCount,
          hourlyData: estimate.elasticity.hourly as unknown as Prisma.InputJsonValue,
          breakEvenJson: estimate.breakEven as unknown as Prisma.InputJsonValue,
          mixedPlanJson: estimate.mixedPlanBest as unknown as Prisma.InputJsonValue,
        },
      },
    },
    include: {
      workload: true,
      recommendation: true,
      costBreakdowns: true,
      simulation: true,
    },
  });

  return {
    scenario: mapRecordToDTO(created),
    estimate,
  };
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const prisma = getPrisma();
  const existing = await prisma.scenario.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return false;
  await prisma.scenario.delete({ where: { id } });
  return true;
}

export async function getDashboardSummary(): Promise<DashboardSummaryDTO> {
  if (!isDatabaseConfigured()) {
    return {
      totalScenarios: 0,
      latestScenario: null,
      recentScenarios: [],
      avgMonthlyCostInr: 0,
      totalPotentialMonthlySavingsInr: 0,
      dbConfigured: false,
      error: 'DATABASE_URL is not configured yet. Connect your free Neon PostgreSQL database to save and track scenarios.',
    };
  }

  try {
    const scenarios = await listScenarios(50);
    const totalScenarios = scenarios.length;
    const latestScenario = scenarios[0] ?? null;
    const avgMonthlyCostInr =
      totalScenarios > 0
        ? Math.round(
            scenarios.reduce((acc, s) => acc + s.cheapestMonthlyCostInr, 0) / totalScenarios
          )
        : 0;
    const totalPotentialMonthlySavingsInr = Math.round(
      scenarios.reduce((acc, s) => acc + s.simulation.moneySavedMonthlyInr, 0)
    );

    return {
      totalScenarios,
      latestScenario,
      recentScenarios: scenarios.slice(0, 6),
      avgMonthlyCostInr,
      totalPotentialMonthlySavingsInr,
      dbConfigured: true,
    };
  } catch (err) {
    console.error('Dashboard summary error:', err);
    return {
      totalScenarios: 0,
      latestScenario: null,
      recentScenarios: [],
      avgMonthlyCostInr: 0,
      totalPotentialMonthlySavingsInr: 0,
      dbConfigured: true,
      error: 'Unable to reach Neon PostgreSQL right now. Verify DATABASE_URL and run Prisma migrations.',
    };
  }
}
