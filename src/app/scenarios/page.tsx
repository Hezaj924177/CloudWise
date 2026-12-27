'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react';
import { DbNotice } from '@/components/DbNotice';
import { formatDateTime, formatInr } from '@/lib/format';
import type { SavedScenarioDTO } from '@/types/cloudwise';

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenarioDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadScenarios() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/scenarios');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load scenarios.');
        setScenarios([]);
        return;
      }
      setScenarios(data.scenarios ?? []);
    } catch {
      setError('Network error loading saved scenarios.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadScenarios();
  }, []);

  async function handleCopyShareUrl(id: string) {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleDelete(id: string, name: string) {
    const confirmed = window.confirm(
      `Delete scenario "${name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete scenario.');
      }
    } catch {
      setError('Network error deleting scenario.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Persisted in Neon PostgreSQL with shareable <code>/scenario/[id]</code> URLs.
          </p>
        </div>
        <Link
          href="/workload"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          New Scenario
        </Link>
      </div>

      {error && <DbNotice message={error} />}

      {loading ? (
        <div className="cw-card p-12 flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <span className="text-sm">Fetching scenarios from database…</span>
        </div>
      ) : scenarios.length === 0 ? (
        <div className="cw-card p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No saved scenarios yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Configure a workload on the Workload Input page and click &ldquo;Save &amp; Share Scenario&rdquo;
            to store it permanently in Neon PostgreSQL.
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
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {scenarios.map((sc) => (
            <div key={sc.id} className="cw-card p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/scenario/${sc.id}`}
                    className="font-semibold text-base text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 truncate block"
                  >
                    {sc.name}
                  </Link>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {sc.workloadType} · {sc.workload.users.toLocaleString('en-IN')} users
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {sc.id}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-700">
                  {sc.recommendation.serviceModel}
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {sc.recommendation.deploymentModel}
                </span>
                {sc.simulation.slaBreachCount > 0 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                    {sc.simulation.slaBreachCount} SLA breach{sc.simulation.slaBreachCount > 1 ? 'es' : ''}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                <div>
                  <div className="text-slate-500">Lowest Monthly</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatInr(sc.cheapestMonthlyCostInr)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Elastic Savings</div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {formatInr(sc.simulation.moneySavedMonthlyInr)}/mo
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400">
                Saved {formatDateTime(sc.createdAt)}
              </div>

              <div className="mt-auto flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href={`/scenario/${sc.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 dark:bg-brand-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-brand-700"
                >
                  Open
                  <ExternalLink className="h-3 w-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleCopyShareUrl(sc.id)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  title="Copy shareable URL"
                >
                  {copiedId === sc.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={deletingId === sc.id}
                  onClick={() => handleDelete(sc.id, sc.name)}
                  className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
                  title="Delete scenario"
                >
                  {deletingId === sc.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
