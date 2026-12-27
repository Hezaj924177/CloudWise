'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Download, SlidersHorizontal, Sparkles } from 'lucide-react';
import { calculateEstimate } from '@/calculations/costCalculator';
import { DEFAULT_WORKLOAD } from '@/calculations/workloadTemplates';
import { BreakEvenChart } from '@/components/BreakEvenChart';
import { CostComparisonChart } from '@/components/CostComparisonChart';
import { formatInr } from '@/lib/format';
import { exportEstimateToPdf } from '@/lib/pdf-export';
import { loadDraftWorkload } from '@/lib/sessionWorkload';
import type { WorkloadInputData } from '@/types/cloudwise';

export default function CostComparisonPage() {
  const [workload, setWorkload] = useState<WorkloadInputData>(DEFAULT_WORKLOAD);

  useEffect(() => {
    setWorkload(loadDraftWorkload());
  }, []);

  const estimate = useMemo(() => calculateEstimate(workload), [workload]);
  const cheapest =
    estimate.costOptions.find((o) => o.isCheapest) ?? estimate.costOptions[0];
  const mostExpensive =
    estimate.costOptions.find((o) => o.key === estimate.mostExpensiveOptionKey) ??
    estimate.costOptions[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Monthly Cost Comparison
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Active workload: <strong className="text-slate-900 dark:text-white">{workload.name}</strong>{' '}
            ({workload.users.toLocaleString('en-IN')} users · {workload.storageGb} GB storage ·{' '}
            {workload.dataOutGb} GB egress · 720 hrs/month)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/workload"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Workload
          </Link>
          <button
            type="button"
            onClick={() => exportEstimateToPdf(estimate)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Highlights */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cw-card p-4 border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20">
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Award className="h-4 w-4" />
            Lowest-Cost Option
          </div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
            {formatInr(cheapest.totalMonthlyInr)}/mo
          </div>
          <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 truncate">
            {cheapest.shortLabel}
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="text-xs font-medium text-slate-500">Savings vs Most Expensive</div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatInr(estimate.savingsVsMostExpensiveInr)}/mo
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            Compared to {mostExpensive.shortLabel} ({formatInr(mostExpensive.totalMonthlyInr)})
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="text-xs font-medium text-slate-500">Shared Storage Cost</div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatInr(estimate.storageCostInr)}/mo
          </div>
          <div className="text-[11px] text-slate-500">{workload.storageGb} GB × ₹2/GB</div>
        </div>

        <div className="cw-card p-4">
          <div className="text-xs font-medium text-slate-500">Data Transfer Out</div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatInr(estimate.transferCostInr)}/mo
          </div>
          <div className="text-[11px] text-slate-500">{workload.dataOutGb} GB × ₹5/GB</div>
        </div>
      </div>

      {/* Stacked Bar Chart */}
      <div className="cw-card p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Monthly Cost Breakdown (Compute + Storage + Data Transfer)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All 5 core options plus the bonus auto-optimized Mixed IaaS plan.
          </p>
        </div>
        <CostComparisonChart options={estimate.costOptions} />
      </div>

      {/* Detailed Comparison Table */}
      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Detailed Monthly Cost Table (30-Day Month)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-3 font-semibold">Option</th>
                <th className="px-4 py-3 font-semibold text-right">Compute</th>
                <th className="px-4 py-3 font-semibold text-right">Storage</th>
                <th className="px-4 py-3 font-semibold text-right">Transfer</th>
                <th className="px-4 py-3 font-semibold text-right">Total / Mo</th>
                <th className="px-5 py-3 font-semibold">Formula Used</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {estimate.costOptions.map((opt) => (
                <tr
                  key={opt.key}
                  className={
                    opt.isCheapest
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  }
                >
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>{opt.label}</span>
                      {opt.isCheapest && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {opt.notes}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{formatInr(opt.computeInr)}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{formatInr(opt.storageInr)}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{formatInr(opt.transferInr)}</td>
                  <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatInr(opt.totalMonthlyInr)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {opt.formulaSummary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bonus: Mixed Reserved + On-Demand Optimizer */}
      <div className="cw-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Mixed Plan Optimizer (Reserved Base + On-Demand Peaks)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluates every integer count of reserved VMs from 0 to peak across Small, Medium, and Large tiers.
            </p>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
            Bonus Feature
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {estimate.vmComparisons.map((vm) => {
            const isBest = vm.vmId === estimate.mixedPlanBest.vmId;
            return (
              <div
                key={vm.vmId}
                className={`rounded-xl border p-4 space-y-2 ${
                  isBest
                    ? 'border-violet-400 dark:border-violet-600 bg-violet-50/40 dark:bg-violet-950/25'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{vm.vmName}</span>
                  {isBest && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-600 text-white">
                      OPTIMAL
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">
                  {vm.specs} · Effective {vm.effectiveCapacityRps} req/s @ 70%
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-500">On-Demand only</span>
                    <span>{formatInr(vm.onDemandComputeInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reserved only (peak {vm.peakInstances})</span>
                    <span>{formatInr(vm.reservedComputeInr)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-violet-700 dark:text-violet-300">
                    <span>Best Mixed ({vm.mixed.reservedCount} reserved)</span>
                    <span>{formatInr(vm.mixed.totalComputeInr)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bonus: On-Premise Break-Even Chart */}
      <div className="cw-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              On-Premise vs Cloud Break-Even Analysis (48 Months)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upfront CapEx: {formatInr(estimate.breakEven.upfrontCapexInr)} ({estimate.breakEven.serversRequired} server
              {estimate.breakEven.serversRequired > 1 ? 's' : ''}) +{' '}
              {formatInr(estimate.breakEven.monthlyOnPremRecurringInr)}/mo recurring power, upkeep, storage &amp; egress.
            </p>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
            Bonus Feature
          </span>
        </div>
        <BreakEvenChart breakEven={estimate.breakEven} />
      </div>
    </div>
  );
}
