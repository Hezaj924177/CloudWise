import type { VmTierConfig, WorkloadType } from '@/config/cloudConfig';

export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';
export type DeploymentModel = 'Public' | 'Private' | 'Hybrid' | 'Community';
export type VmSizeId = VmTierConfig['id'];

export interface WorkloadInputData {
  name: string;
  description?: string;
  workloadType: WorkloadType;
  users: number;
  /** Exactly 24 hourly request-per-second values (00:00 to 23:00) */
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  osControlRequired: boolean;
  dataOnCampus: boolean;
  /** Optional Unit 3 flag for Community deployment recommendations */
  sharedConsortium?: boolean;
}

export interface CostBreakdownItem {
  key: 'iaas_on_demand' | 'iaas_reserved' | 'iaas_mixed' | 'paas' | 'saas' | 'on_premise';
  label: string;
  shortLabel: string;
  serviceModel: ServiceModel | 'On-Premise';
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalMonthlyInr: number;
  isCheapest: boolean;
  notes: string;
  formulaSummary: string;
  meta?: {
    vmSize?: VmSizeId;
    vmName?: string;
    peakInstances?: number;
    reservedInstances?: number;
    monthlyInstanceHours?: number;
    oneTimeCapexInr?: number;
    monthlyAmortizedCapexInr?: number;
    monthlyPowerAndUpkeepInr?: number;
    serversRequired?: number;
  };
}

export interface VmSizeComparison {
  vmId: VmSizeId;
  vmName: string;
  specs: string;
  capacityRps: number;
  effectiveCapacityRps: number;
  hourlyRateInr: number;
  reservedHourlyRateInr: number;
  peakInstances: number;
  dailyElasticInstanceHours: number;
  dailyFixedInstanceHours: number;
  onDemandComputeInr: number;
  fixedPeakComputeInr: number;
  reservedComputeInr: number;
  mixed: {
    reservedCount: number;
    reservedComputeInr: number;
    onDemandComputeInr: number;
    totalComputeInr: number;
    savingsVsOnDemandInr: number;
    savingsVsReservedInr: number;
  };
}

export interface ElasticityHourPoint {
  hour: number;
  hourLabel: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityPerInstance: number;
  servedCapacityRps: number;
  isSlaBreach: boolean;
  deficitInstances: number;
  wastedInstancesFixed: number;
}

export interface ElasticitySimulation {
  selectedVmId: VmSizeId;
  selectedVmName: string;
  hourlyRateInr: number;
  capacityRps: number;
  effectiveCapacityRps: number;
  peakInstances: number;
  totalElasticInstanceHoursPerDay: number;
  totalFixedInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  monthlyElasticComputeInr: number;
  monthlyFixedPeakComputeInr: number;
  moneySavedMonthlyInr: number;
  savingsPct: number;
  slaBreachCount: number;
  slaBreachHours: ElasticityHourPoint[];
  hourly: ElasticityHourPoint[];
}

export interface BreakEvenPoint {
  month: number;
  monthLabel: string;
  onPremiseCumulativeInr: number;
  onDemandIaasCumulativeInr: number;
  reservedIaasCumulativeInr: number;
  mixedIaasCumulativeInr: number;
  paasCumulativeInr: number;
  saasCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  serversRequired: number;
  upfrontCapexInr: number;
  monthlyOnPremRecurringInr: number;
  points: BreakEvenPoint[];
  breakEvenMonths: {
    vsOnDemandIaas: number | null;
    vsReservedIaas: number | null;
    vsMixedIaas: number | null;
    vsPaas: number | null;
    vsSaas: number | null;
  };
}

export interface RecommendationRule {
  id: string;
  category: 'service' | 'deployment';
  condition: string;
  result: ServiceModel | DeploymentModel;
  rationale: string;
}

export interface RecommendationOutput {
  serviceModel: ServiceModel;
  serviceRuleId: string;
  serviceReason: string;
  serviceAlternative: string;
  deploymentModel: DeploymentModel;
  deploymentRuleId: string;
  deploymentReason: string;
  deploymentAlternative: string;
  signals: string[];
  triggeredRules: RecommendationRule[];
}

export interface WorkloadSummaryStats {
  peakRps: number;
  peakHourLabel: string;
  avgRps: number;
  minRps: number;
  peakToAvgRatio: number;
  totalDailyRequests: number;
}

export interface EstimateResult {
  parameters: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    hoursPerMonth: number;
    daysPerMonth: number;
  };
  workload: WorkloadInputData;
  stats: WorkloadSummaryStats;
  storageCostInr: number;
  transferCostInr: number;
  costOptions: CostBreakdownItem[];
  cheapestOptionKey: CostBreakdownItem['key'];
  mostExpensiveOptionKey: CostBreakdownItem['key'];
  savingsVsMostExpensiveInr: number;
  recommendedIaasSize: VmSizeId;
  vmComparisons: VmSizeComparison[];
  mixedPlanBest: VmSizeComparison;
  elasticity: ElasticitySimulation;
  paasElasticity: ElasticitySimulation;
  breakEven: BreakEvenAnalysis;
  recommendation: RecommendationOutput;
  generatedAt: string;
}

export interface SavedScenarioDTO {
  id: string;
  name: string;
  description: string | null;
  workloadType: string;
  createdAt: string;
  updatedAt: string;
  workload: WorkloadInputData;
  recommendation: {
    serviceModel: ServiceModel;
    deploymentModel: DeploymentModel;
    serviceRuleId: string;
    deploymentRuleId: string;
    serviceReason: string;
    deploymentReason: string;
    serviceAlternative: string;
    deploymentAlternative: string;
    signals: string[];
  };
  costBreakdowns: CostBreakdownItem[];
  simulation: {
    selectedVmId: VmSizeId;
    selectedVmName: string;
    peakInstances: number;
    overProvisioningWastePct: number;
    monthlyFixedCostInr: number;
    monthlyElasticCostInr: number;
    moneySavedMonthlyInr: number;
    savingsPct: number;
    slaBreachCount: number;
    hourlyData: ElasticityHourPoint[];
    breakEvenJson: BreakEvenAnalysis;
    mixedPlanJson: VmSizeComparison;
  };
  cheapestMonthlyCostInr: number;
}

export interface DashboardSummaryDTO {
  totalScenarios: number;
  latestScenario: SavedScenarioDTO | null;
  recentScenarios: SavedScenarioDTO[];
  avgMonthlyCostInr: number;
  totalPotentialMonthlySavingsInr: number;
  dbConfigured: boolean;
  error?: string;
}
