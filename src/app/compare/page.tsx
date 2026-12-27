'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DbNotice } from '@/components/DbNotice';
import { formatInr, formatShortInr } from '@/lib/format';
import type { SavedScenarioDTO } from '@/types/cloudwise';

function CompareContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get('a') ?? '';

  const [scenarios, setScenarios] = useState<SavedScenarioDTO[]>([]);
  const [idA, setIdA] = useState(initialA);
  const [idB, setIdB] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/scenarios')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not load scenarios.');
          return;
        }
        const list: SavedScenarioDTO[] = data.scenarios ?? [];
        setScenarios(list);
        if (list.length >= 1) {
          setIdA((prev) => (prev && list.some((s) => s.id === prev) ? prev : list[0].id));
        }
        if (list.length >= 2) {
          setIdB((prev) =>
            prev && list.some((s) => s.id === prev)
              ? prev
              : list.find((s) => s.id !== (initialA || list[0].id))?.id ?? list[1].id
          );
        }
      })
      .catch(() => setError('Network error fetching scenarios.'))
      .finally(() => setLoading(false));
  }, [initialA]);

  const scA = scenarios.find((s) => s.id === idA) ?? null;
  const scB = scenarios.find((s) => s.id === idB) ?? null;

  const getCost = (sc: SavedScenarioDTO, key: string) =>
    sc.costBreakdowns.find((c) => c.key === key);

  const cheapestA = scA?.costBreakdowns.find((c) => c.isCheapest) ?? scA?.costBreakdowns[0];
  const cheapestB = scB?.costBreakdowns.find((c) => c.isCheapest) ?? scB?.costBreakdowns[0];

  const chartData =
    scA && scB
      ? [
          {
            option: 'On-Demand',
            [scA.name]: Math.round(getCost(scA, 'iaas_on_demand')?.totalMonthlyInr ?? 0),
            [scB.name]: Math.round(getCost(scB, 'iaas_on_demand')?.totalMonthlyInr ?? 0),
          },
          {
            option: 'Reserved',
            [scA.name]: Math.round(getCost(scA, 'iaas_reserved')?.totalMonthlyInr ?? 0),
            [scB.name]: Math.round(getCost(scB, 'iaas_reserved')?.totalMonthlyInr ?? 0),
          },
          {
            option: 'Mixed',
            [scA.name]: Math.round(getCost(scA, 'iaas_mixed')?.totalMonthlyInr ?? 0),
            [scB.name]: Math.round(getCost(scB, 'iaas_mixed')?.totalMonthlyInr ?? 0),
          },
          {
            option: 'PaaS',
            [scA.name]: Math.round(getCost(scA, 'paas')?.totalMonthlyInr ?? 0),
            [scB.name]: Math.round(getCost(scB, 'paas')?.totalMonthlyInr ?? 0),
          },
          {
            option: 'SaaS',
            [scA.name]: Math.round(getCost(scA, 'saas')?.totalMonthlyInr ?? 0),
            [scB.name]: Math.round(getCost(scB, 'saas')?.totalMonthlyInr ?? 0),
          },
          {
            option: 'On-Prem',
            [scA.name]: Math.round(getCost(scA, 'on_premise')?.totalMonthlyInr ?? 0),
            [scB.name]: Math.round(getCost(scB, 'on_premise')?.totalMonthlyInr ?? 0),
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Compare Saved Scenarios
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Select any two saved scenarios from Neon PostgreSQL to inspect side-by-side differences.
        </p>
      </div>

      {error && <DbNotice message={error} />}

      {loading ? (
        <div className="cw-card p-12 flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <span className="text-sm">Loading saved scenarios…</span>
        </div>
      ) : scenarios.length < 2 ? (
        <div className="cw-card p-10 text-center space-y-3">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Save at least 2 scenarios to compare side-by-side
          </p>
          <p className="text-xs text-slate-500">
            Currently saved: {scenarios.length}. Create and save two workloads on the Workload Input page.
          </p>
          <Link
            href="/workload"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Scenario
          </Link>
        </div>
      ) : (
        <>
          <div className="cw-card p-5 grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sel-a" className="block text-xs font-semibold text-brand-700 dark:text-brand-400 mb-1.5">
                Scenario A
              </label>
              <select
                id="sel-a"
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="cw-input"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.workloadType} · {formatInr(s.cheapestMonthlyCostInr)}/mo)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sel-b" className="block text-xs font-semibold text-indigo-700 dark:text-indigo-400 mb-1.5">
                Scenario B
              </label>
              <select
                id="sel-b"
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="cw-input"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.workloadType} · {formatInr(s.cheapestMonthlyCostInr)}/mo)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {scA && scB && (
            <>
              <div className="cw-card p-5 space-y-3">
                <h2 className="text-base font-semibold">Total Monthly Cost Comparison</h2>
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} vertical={false} />
                      <XAxis dataKey="option" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tickFormatter={(v) => formatShortInr(Number(v))} tick={{ fontSize: 11, fill: '#64748b' }} width={64} />
                      <Tooltip
                        formatter={(value: number) => formatInr(value)}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: 'rgba(15, 23, 42, 0.96)',
                          color: '#f8fafc',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey={scA.name} fill="#2563eb" radius={[4, 4, 0, 0]} />
                      <Bar dataKey={scB.name} fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="cw-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-5 py-3">Metric</th>
                        <th className="px-5 py-3 text-right text-brand-700 dark:text-brand-400">
                          {scA.name}
                        </th>
                        <th className="px-5 py-3 text-right text-indigo-700 dark:text-indigo-400">
                          {scB.name}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {[
                        ['Workload Type', scA.workloadType, scB.workloadType],
                        ['Users', scA.workload.users.toLocaleString('en-IN'), scB.workload.users.toLocaleString('en-IN')],
                        ['Service Model', scA.recommendation.serviceModel, scB.recommendation.serviceModel],
                        ['Deployment Model', scA.recommendation.deploymentModel, scB.recommendation.deploymentModel],
                        ['Lowest Monthly Cost', formatInr(scA.cheapestMonthlyCostInr), formatInr(scB.cheapestMonthlyCostInr)],
                        ['Compute (Lowest Opt.)', formatInr(cheapestA?.computeInr ?? 0), formatInr(cheapestB?.computeInr ?? 0)],
                        ['Storage Cost', formatInr(cheapestA?.storageInr ?? 0), formatInr(cheapestB?.storageInr ?? 0)],
                        ['Data Transfer Cost', formatInr(cheapestA?.transferInr ?? 0), formatInr(cheapestB?.transferInr ?? 0)],
                        ['Potential Elastic Savings', formatInr(scA.simulation.moneySavedMonthlyInr), formatInr(scB.simulation.moneySavedMonthlyInr)],
                        ['Over-Provision Waste %', `${scA.simulation.overProvisioningWastePct}%`, `${scB.simulation.overProvisioningWastePct}%`],
                        ['SLA Breach Hours', String(scA.simulation.slaBreachCount), String(scB.simulation.slaBreachCount)],
                      ].map(([label, valA, valB]) => (
                        <tr key={label}>
                          <td className="px-5 py-3 font-medium text-slate-700 dark:text-slate-300">
                            {label}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold">{valA}</td>
                          <td className="px-5 py-3 text-right font-semibold">{valB}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="cw-card p-12 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
