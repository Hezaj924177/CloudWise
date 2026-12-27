'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  GitCompareArrows,
  Loader2,
  Trash2,
} from 'lucide-react';
import { BreakEvenChart } from '@/components/BreakEvenChart';
import { CostComparisonChart } from '@/components/CostComparisonChart';
import { DbNotice } from '@/components/DbNotice';
import { ElasticityChart } from '@/components/ElasticityChart';
import { formatDateTime, formatInr } from '@/lib/format';
import { exportEstimateToPdf } from '@/lib/pdf-export';
import type { EstimateResult, SavedScenarioDTO } from '@/types/cloudwise';

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? '';

  const [scenario, setScenario] = useState<SavedScenarioDTO | null>(null);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    fetch(`/api/scenarios/${id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Scenario not found.');
        }
        setScenario(data.scenario);
        setEstimate(data.estimate);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load scenario.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  async function handleDelete() {
    if (!scenario) return;
    if (!window.confirm(`Delete scenario "${scenario.name}" permanently?`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/scenarios/${scenario.id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/scenarios');
      } else {
        const data = await res.json();
        setError(data.error || 'Could not delete scenario.');
      }
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="cw-card p-14 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <span className="text-sm">Loading shared scenario <code>{id}</code>…</span>
      </div>
    );
  }

  if (error || !scenario || !estimate) {
    return (
      <div className="space-y-4">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Saved Scenarios
        </Link>
        <DbNotice message={error || 'Scenario could not be loaded.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-600 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Scenarios
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex flex-wrap items-center gap-2.5">
            {scenario.name}
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              ID: {scenario.id}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {scenario.workloadType} · {scenario.workload.users.toLocaleString('en-IN')} users ·
            Saved {formatDateTime(scenario.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied URL!' : 'Copy Share Link'}
          </button>
          <Link
            href={`/compare?a=${scenario.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare
          </Link>
          <button
            type="button"
            onClick={() => exportEstimateToPdf(estimate, scenario.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Recommendation Card */}
      <div className="rounded-xl bg-gradient-to-br from-navy-900 to-brand-800 text-white p-6 grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
            Recommended Service Model (Rule {estimate.recommendation.serviceRuleId})
          </div>
          <div className="text-3xl font-bold">{estimate.recommendation.serviceModel}</div>
          <p className="text-sm text-blue-100 leading-relaxed">
            {estimate.recommendation.serviceReason}
          </p>
        </div>
        <div className="space-y-2 md:border-l md:border-white/15 md:pl-6">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
            Recommended Deployment (Rule {estimate.recommendation.deploymentRuleId})
          </div>
          <div className="text-3xl font-bold">{estimate.recommendation.deploymentModel} Cloud</div>
          <p className="text-sm text-blue-100 leading-relaxed">
            {estimate.recommendation.deploymentReason}
          </p>
        </div>
      </div>

      {/* Cost Breakdown Chart & Table */}
      <div className="cw-card p-5 space-y-4">
        <h2 className="text-base font-semibold">Monthly Cost Comparison</h2>
        <CostComparisonChart options={estimate.costOptions} />
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-navy-950 uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2.5">Option</th>
                <th className="px-4 py-2.5 text-right">Compute</th>
                <th className="px-4 py-2.5 text-right">Storage</th>
                <th className="px-4 py-2.5 text-right">Transfer</th>
                <th className="px-4 py-2.5 text-right">Total / Mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {estimate.costOptions.map((opt) => (
                <tr key={opt.key} className={opt.isCheapest ? 'bg-emerald-50/50 dark:bg-emerald-950/25 font-semibold' : ''}>
                  <td className="px-4 py-2.5">{opt.label}</td>
                  <td className="px-4 py-2.5 text-right">{formatInr(opt.computeInr)}</td>
                  <td className="px-4 py-2.5 text-right">{formatInr(opt.storageInr)}</td>
                  <td className="px-4 py-2.5 text-right">{formatInr(opt.transferInr)}</td>
                  <td className="px-4 py-2.5 text-right font-bold">{formatInr(opt.totalMonthlyInr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Elasticity */}
      <div className="cw-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">
            Elasticity Simulation ({estimate.elasticity.selectedVmName})
          </h2>
          <div className="flex flex-wrap gap-3 text-xs tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
              Saved: {formatInr(estimate.elasticity.moneySavedMonthlyInr)}/mo
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">
              Waste: {estimate.elasticity.overProvisioningWastePct}%
            </span>
            <span className={estimate.elasticity.slaBreachCount > 0 ? 'text-red-600 font-semibold' : 'text-emerald-600 font-semibold'}>
              SLA breaches: {estimate.elasticity.slaBreachCount}
            </span>
          </div>
        </div>
        <ElasticityChart hourly={estimate.elasticity.hourly} />
      </div>

      {/* Break-even */}
      <div className="cw-card p-5 space-y-3">
        <h2 className="text-base font-semibold">On-Premise vs Cloud Break-Even Analysis</h2>
        <BreakEvenChart breakEven={estimate.breakEven} />
      </div>
    </div>
  );
}
