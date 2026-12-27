/**
 * CloudWise Central Configuration File (Single Source of Truth)
 * ABES Engineering College · Cloud Hackathon 2026 · Problem 2
 *
 * EVERY system parameter and ABES Cloud rate card value is defined here.
 * All calculation modules, APIs, charts, and UI labels import from this file.
 * To test a viva parameter change (e.g., targetUtilisation or scaleUpDelayHours),
 * edit ONLY this file and redeploy.
 */

export const SYSTEM_PARAMETERS = {
  /** Target utilisation per instance (70%) */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour */
  minInstances: 1,
  /** Scale-up delay in hours (a newly launched instance serves traffic from the next hour) */
  scaleUpDelayHours: 1,
  /** Monthly billing period in days */
  daysPerMonth: 30,
  /** Hours in one day */
  hoursPerDay: 24,
  /** Total monthly hours (30 * 24 = 720) */
  hoursPerMonth: 720,
} as const;

export const CURRENCY = {
  symbol: '₹',
  code: 'INR',
  locale: 'en-IN',
} as const;

export interface VmTierConfig {
  id: 'small' | 'medium' | 'large';
  name: string;
  shortName: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

export const RATE_CARD = {
  iaasVms: [
    {
      id: 'small',
      name: 'IaaS VM Small',
      shortName: 'Small (2 vCPU, 4 GB)',
      vcpu: 2,
      ramGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    {
      id: 'medium',
      name: 'IaaS VM Medium',
      shortName: 'Medium (4 vCPU, 8 GB)',
      vcpu: 4,
      ramGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    {
      id: 'large',
      name: 'IaaS VM Large',
      shortName: 'Large (8 vCPU, 16 GB)',
      vcpu: 8,
      ramGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  ] as readonly VmTierConfig[],

  /** Reserved IaaS: 40% discount, billed for all 720 hours of the month */
  reservedIaasDiscount: 0.4,

  /** PaaS managed app instance */
  paas: {
    name: 'PaaS App Instance',
    hourlyRateInr: 6,
    capacityRps: 150,
  },

  /** SaaS subscription (per user per month, unlimited req/s) */
  saas: {
    name: 'SaaS Subscription',
    monthlyPerUserInr: 150,
    capacityRps: Infinity,
  },

  /** On-premise server (= VM Large equivalent) */
  onPremise: {
    name: 'On-Premise Server (= VM Large)',
    oneTimeCostInr: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeepInr: 3000,
    capacityRps: 400,
  },

  /** Shared storage & data transfer out rates */
  storagePerGbMonthInr: 2,
  dataTransferOutPerGbInr: 5,
} as const;

export const APP_METADATA = {
  projectName: 'CloudWise',
  tagline: 'Make Smarter Cloud Decisions.',
  headline: 'Choose the Right Cloud. Optimize Every Rupee.',
  problemNumber: 2,
  courseCode: '25VA302',
  maxBreakEvenMonths: 48,
} as const;

export const WORKLOAD_TYPES = [
  'College ERP',
  'Food Delivery',
  'E-commerce',
  'Learning Management System',
  'Custom Workload',
] as const;

export type WorkloadType = (typeof WORKLOAD_TYPES)[number];
