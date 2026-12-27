'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FolderKanban,
  Loader2,
  Plus,
  Server,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { DbNotice } from '@/components/DbNotice';
import { formatDateTime, formatInr } from '@/lib/format';
import type { DashboardSummaryDTO } from '@/types/cloudwise';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/dashboard')
      .then((res) => res.json())
      .then((data: DashboardSummaryDTO) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) {
          setSummary({
            totalScenarios: 0,
            latestScenario: null,
            recentScenarios: [],
            avgMonthlyCostInr: 0,
            totalPotentialMonthlySavingsInr: 0,
            dbConfigured: false,
            error: 'Could not reach /api/dashboard.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const latest = summary?.latestScenario ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Overview of saved startup scenarios, recommendations, and elastic scaling savings.
          </p>
        </div>
        <Link
          href="/workload"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Scenario
        </Link>
      </div>

      {loading ? (
        <div className="cw-card p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <span className="text-sm">Loading dashboard metrics from Neon PostgreSQL…</span>
        </div>
      ) : (
        <>
          {summary?.error && <DbNotice message={summary.error} />}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <div className="cw-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Saved Scenarios</span>
                <FolderKanban className="h-4 w-4 text-brand-600" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {summary?.totalScenarios ?? 0}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Persisted in Neon DB</div>
            </div>

            <div className="cw-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Service Model</span>
                <Server className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {latest ? latest.recommendation.serviceModel : '—'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                {latest ? `Rule ${latest.recommendation.serviceRuleId}` : 'No scenarios yet'}
              </div>
            </div>

            <div className="cw-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Deployment Model</span>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {latest ? latest.recommendation.deploymentModel : '—'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                {latest ? `Rule ${latest.recommendation.deploymentRuleId}` : 'No scenarios yet'}
              </div>
            </div>

            <div className="cw-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Est. Monthly Cost</span>
                <Wallet className="h-4 w-4 text-brand-600" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {latest ? formatInr(latest.cheapestMonthlyCostInr) : '₹0'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                {latest ? latest.name : 'Create a scenario'}
              </div>
            </div>

            <div className="cw-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Potential Savings</span>
                <TrendingDown className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatInr(latest?.simulation.moneySavedMonthlyInr ?? 0)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {latest ? `${latest.simulation.savingsPct}% via elasticity` : 'Elastic vs fixed peak'}
              </div>
            </div>
          </div>

          {/* Recent Saved Scenarios */}
          <div className="cw-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Recent Saved Scenarios
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any scenario to inspect its shareable report, costs, and elasticity chart.
                </p>
              </div>
              <Link
                href="/scenarios"
                className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {summary && summary.recentScenarios.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Scenario</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Recommendation</th>
                      <th className="px-4 py-3 font-semibold text-right">Lowest Cost / Mo</th>
                      <th className="px-4 py-3 font-semibold text-right">Elastic Savings</th>
                      <th className="px-4 py-3 font-semibold text-right">Saved On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {summary.recentScenarios.map((sc) => (
                      <tr
                        key={sc.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/scenario/${sc.id}`}
                            className="font-semibold text-brand-700 dark:text-brand-400 hover:underline"
                          >
                            {sc.name}
                          </Link>
                          <div className="text-[11px] text-slate-500 font-mono">
                            /scenario/{sc.id}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 text-xs">
                          {sc.workloadType}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            <span className="px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-700">
                              {sc.recommendation.serviceModel}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {sc.recommendation.deploymentModel}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                          {formatInr(sc.cheapestMonthlyCostInr)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                          {formatInr(sc.simulation.moneySavedMonthlyInr)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(sc.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No saved scenarios found yet.
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Start with a workload template on the Workload Input page to run cost comparisons
                  and save your first scenario to Neon PostgreSQL.
                </p>
                <Link
                  href="/workload"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create First Scenario
                </Link>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid sm:grid-cols-3 gap-4">
            <Link href="/cost-comparison" className="cw-card p-5 hover:border-brand-300 dark:hover:border-brand-700 transition-colors group">
              <h3 className="font-semibold text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400">
                Compare Monthly Costs →
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Inspect On-Demand, Reserved, Mixed Plan, PaaS, SaaS, and On-Premise break-even.
              </p>
            </Link>
            <Link href="/simulator" className="cw-card p-5 hover:border-brand-300 dark:hover:border-brand-700 transition-colors group">
              <h3 className="font-semibold text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400">
                Run Elasticity Simulator →
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Test 24-hour traffic spikes, 1-hour scale-up delay, and SLA breach hours.
              </p>
            </Link>
            <Link href="/compare" className="cw-card p-5 hover:border-brand-300 dark:hover:border-brand-700 transition-colors group">
              <h3 className="font-semibold text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400">
                Compare Two Scenarios →
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Select any two saved scenarios for a clean side-by-side comparison.
              </p>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
