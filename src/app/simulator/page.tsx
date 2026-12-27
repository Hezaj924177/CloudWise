'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RotateCcw, Zap } from 'lucide-react';
import { calculateEstimate } from '@/calculations/costCalculator';
import { DEFAULT_WORKLOAD, WORKLOAD_TEMPLATES } from '@/calculations/workloadTemplates';
import { ElasticityChart } from '@/components/ElasticityChart';
import { SYSTEM_PARAMETERS } from '@/config/cloudConfig';
import { formatInr } from '@/lib/format';
import { exportEstimateToPdf } from '@/lib/pdf-export';
import { loadDraftWorkload, saveDraftWorkload } from '@/lib/sessionWorkload';
import type { WorkloadInputData } from '@/types/cloudwise';

export default function SimulatorPage() {
  const [workload, setWorkload] = useState<WorkloadInputData>(DEFAULT_WORKLOAD);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setWorkload(loadDraftWorkload());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveDraftWorkload(workload);
  }, [workload, hydrated]);

  const estimate = useMemo(() => calculateEstimate(workload), [workload]);
  const sim = estimate.elasticity;

  function updateHourTraffic(index: number, raw: string) {
    const val = Number(raw);
    const safe = Number.isFinite(val) && val >= 0 ? Math.min(100_000, val) : 0;
    const nextCurve = [...workload.trafficCurve];
    nextCurve[index] = safe;
    setWorkload((prev) => ({ ...prev, trafficCurve: nextCurve }));
  }

  function injectSpike(hour: number) {
    const nextCurve = [...workload.trafficCurve];
    nextCurve[hour] = Math.min(100_000, Math.round(Math.max(500, nextCurve[hour] * 2.5)));
    setWorkload((prev) => ({ ...prev, trafficCurve: nextCurve }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Elasticity Simulator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            24-hour autoscaling model for{' '}
            <strong className="text-slate-900 dark:text-white">{workload.name}</strong> using{' '}
            {sim.selectedVmName} ({sim.effectiveCapacityRps} req/s effective @{' '}
            {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% util).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => injectSpike(14)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-semibold hover:bg-amber-100"
          >
            <Zap className="h-3.5 w-3.5" />
            Inject 14:00 Spike
          </button>
          <button
            type="button"
            onClick={() => setWorkload(WORKLOAD_TEMPLATES[1].workload)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => exportEstimateToPdf(estimate)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="cw-card p-4">
          <div className="text-[11px] font-medium text-slate-500">Fixed Peak Cost / Mo</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatInr(sim.monthlyFixedPeakComputeInr)}
          </div>
          <div className="text-[11px] text-slate-500">{sim.peakInstances} VMs × 720 hrs</div>
        </div>
        <div className="cw-card p-4">
          <div className="text-[11px] font-medium text-slate-500">Elastic Cost / Mo</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-brand-700 dark:text-brand-400">
            {formatInr(sim.monthlyElasticComputeInr)}
          </div>
          <div className="text-[11px] text-slate-500">
            {sim.totalElasticInstanceHoursPerDay * 30} VM-hrs/mo
          </div>
        </div>
        <div className="cw-card p-4">
          <div className="text-[11px] font-medium text-slate-500">Money Saved / Mo</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatInr(sim.moneySavedMonthlyInr)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            {sim.savingsPct}% savings vs fixed peak
          </div>
        </div>
        <div className="cw-card p-4">
          <div className="text-[11px] font-medium text-slate-500">Over-Provision Waste</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {sim.overProvisioningWastePct}%
          </div>
          <div className="text-[11px] text-slate-500">Idle fixed peak hours</div>
        </div>
        <div
          className={`cw-card p-4 col-span-2 lg:col-span-1 ${
            sim.slaBreachCount > 0
              ? 'border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30'
              : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
          }`}
        >
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            SLA Breach Hours
          </div>
          <div
            className={`mt-1 text-xl font-bold tabular-nums ${
              sim.slaBreachCount > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {sim.slaBreachCount} / 24
          </div>
          <div className="text-[11px] text-slate-500">
            Delay: {SYSTEM_PARAMETERS.scaleUpDelayHours} hr
          </div>
        </div>
      </div>

      {/* SLA Breach Warning Banner */}
      {sim.slaBreachCount > 0 ? (
        <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              {sim.slaBreachCount} SLA breach hour{sim.slaBreachCount > 1 ? 's' : ''} detected due
              to the {SYSTEM_PARAMETERS.scaleUpDelayHours}-hour scale-up delay
            </p>
            <p className="text-xs leading-relaxed">
              Breached hours:{' '}
              <strong>{sim.slaBreachHours.map((h) => `${h.hourLabel} (-${h.deficitInstances})`).join(', ')}</strong>
              . Newly requested instances only begin serving traffic in the next hour.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-4 flex items-center gap-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>No SLA breaches across this 24-hour traffic curve.</span>
        </div>
      )}

      {/* Main Chart */}
      <div className="cw-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Hourly Scaling Curve (Required vs Available vs Fixed Peak)
          </h2>
          <span className="text-[11px] font-mono text-slate-500">
            Red dots mark SLA breach hours
          </span>
        </div>
        <ElasticityChart hourly={sim.hourly} />
      </div>

      {/* Interactive 24-Hour Table */}
      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              24-Hour Simulation Table (Edit Traffic Inline)
            </h2>
            <p className="text-xs text-slate-500">
              Change any hour&apos;s req/s value to instantly see how scaling and SLA breaches respond.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2.5">Hour</th>
                <th className="px-4 py-2.5">Traffic (req/s)</th>
                <th className="px-4 py-2.5 text-center">Required</th>
                <th className="px-4 py-2.5 text-center">Available (w/ Delay)</th>
                <th className="px-4 py-2.5 text-center">Fixed Peak</th>
                <th className="px-4 py-2.5 text-right">Served Cap.</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sim.hourly.map((pt) => (
                <tr
                  key={pt.hour}
                  className={
                    pt.isSlaBreach
                      ? 'bg-red-50/60 dark:bg-red-950/25'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  }
                >
                  <td className="px-4 py-2 font-mono font-semibold">{pt.hourLabel}</td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      min={0}
                      max={100_000}
                      value={workload.trafficCurve[pt.hour]}
                      onChange={(e) => updateHourTraffic(pt.hour, e.target.value)}
                      className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 px-2 py-1 tabular-nums text-xs font-medium"
                    />
                  </td>
                  <td className="px-4 py-2 text-center font-semibold text-brand-700 dark:text-brand-400 tabular-nums">
                    {pt.neededInstances}
                  </td>
                  <td className="px-4 py-2 text-center font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {pt.activeInstances}
                  </td>
                  <td className="px-4 py-2 text-center text-slate-500 tabular-nums">
                    {pt.fixedPeakInstances}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {pt.servedCapacityRps} req/s
                  </td>
                  <td className="px-4 py-2 text-right">
                    {pt.isSlaBreach ? (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300 font-bold">
                        BREACH (-{pt.deficitInstances})
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-semibold">
                        OK
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Algorithm Assumptions */}
      <div className="cw-card p-5 space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Scaling Algorithm &amp; Assumptions
        </h3>
        <p className="font-mono bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200">
          instancesNeeded(h) = max({SYSTEM_PARAMETERS.minInstances}, ceil(rps(h) ÷ (capacity ×{' '}
          {SYSTEM_PARAMETERS.targetUtilisation})))
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Hour 0 starts warm with <code>needed[0]</code> instances already serving.</li>
          <li>Scale-down is immediate when demand drops to avoid paying for idle capacity.</li>
          <li>
            Scale-up takes <strong>{SYSTEM_PARAMETERS.scaleUpDelayHours} hour</strong>: newly
            requested instances begin serving only at hour <code>h + {SYSTEM_PARAMETERS.scaleUpDelayHours}</code>.
          </li>
          <li>
            Any hour where <code>available &lt; needed</code> is reported transparently as an SLA breach.
          </li>
        </ul>
      </div>
    </div>
  );
}
