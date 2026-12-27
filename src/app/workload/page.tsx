'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { calculateEstimate } from '@/calculations/costCalculator';
import { formatHour } from '@/calculations/elasticitySimulator';
import { DEFAULT_WORKLOAD, WORKLOAD_TEMPLATES } from '@/calculations/workloadTemplates';
import { WORKLOAD_TYPES, type WorkloadType } from '@/config/cloudConfig';
import { formatInr } from '@/lib/format';
import { loadDraftWorkload, saveDraftWorkload } from '@/lib/sessionWorkload';
import type { WorkloadInputData } from '@/types/cloudwise';

export default function WorkloadPage() {
  const router = useRouter();
  const [workload, setWorkload] = useState<WorkloadInputData>(DEFAULT_WORKLOAD);
  const [hydrated, setHydrated] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState<{ kind: 'ok' | 'info' | 'err'; text: string } | null>(null);

  const [csvDraft, setCsvDraft] = useState('');
  const [showCsv, setShowCsv] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setWorkload(loadDraftWorkload());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveDraftWorkload(workload);
    }
  }, [workload, hydrated]);

  const estimate = useMemo(() => calculateEstimate(workload), [workload]);
  const maxTraffic = Math.max(10, ...workload.trafficCurve);

  function updateField<K extends keyof WorkloadInputData>(key: K, value: WorkloadInputData[K]) {
    setValidationError(null);
    setWorkload((prev) => ({ ...prev, [key]: value }));
  }

  function updateHour(index: number, raw: string) {
    const val = Number(raw);
    const safe = Number.isFinite(val) && val >= 0 ? Math.min(100_000, val) : 0;
    const next = [...workload.trafficCurve];
    next[index] = safe;
    updateField('trafficCurve', next);
  }

  function applyCsv() {
    const parts = csvDraft
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length !== 24) {
      setCsvError(`Expected exactly 24 numbers, received ${parts.length}.`);
      return;
    }
    const nums = parts.map(Number);
    if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 100_000)) {
      setCsvError('Every value must be a number between 0 and 100,000.');
      return;
    }
    setCsvError(null);
    updateField('trafficCurve', nums);
    setShowCsv(false);
  }

  async function handleAiParse(e: React.FormEvent) {
    e.preventDefault();
    if (aiPrompt.trim().length < 8) {
      setAiNote({ kind: 'err', text: 'Enter a short sentence describing your app and traffic.' });
      return;
    }
    setAiLoading(true);
    setAiNote(null);
    try {
      const res = await fetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiNote({ kind: 'err', text: data.error || 'Could not parse workload.' });
        return;
      }
      setWorkload(data.workload);
      setAiNote({
        kind: data.source === 'huggingface' ? 'ok' : 'info',
        text:
          data.source === 'huggingface'
            ? `Prefilled using Hugging Face (${data.model}). Review before saving.`
            : 'Prefilled using built-in smart parser (add HF_API_TOKEN for LLM mode).',
      });
    } catch {
      setAiNote({ kind: 'err', text: 'Network error contacting /api/ai-parse.' });
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSaveScenario() {
    if (!workload.name.trim()) {
      setValidationError('Please enter a workload name before saving.');
      return;
    }
    if (workload.users < 1) {
      setValidationError('Number of users must be at least 1.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Failed to save scenario.');
        return;
      }
      router.push(data.sharePath);
    } catch {
      setSaveError('Network error while saving scenario.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Workload Input
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Configure your startup workload or pick a template. Results update live as you type.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/cost-comparison"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            View Costs
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={handleSaveScenario}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkCheck className="h-4 w-4" />}
            Save &amp; Share Scenario
          </button>
        </div>
      </div>

      {/* Optional AI Workload Assistant */}
      <form
        onSubmit={handleAiParse}
        className="rounded-xl border border-brand-200 dark:border-brand-800 bg-gradient-to-r from-brand-50 via-white to-indigo-50/70 dark:from-brand-950/50 dark:via-navy-900 dark:to-indigo-950/40 p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="ai-input"
            className="text-xs font-semibold text-brand-800 dark:text-brand-300 flex items-center gap-1.5"
          >
            <Sparkles className="h-4 w-4" />
            Optional AI Workload Assistant (Plain English → Form)
          </label>
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300">
            Free Bonus
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="ai-input"
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="e.g. Food delivery app for 400 users, 500 GB storage, 700 GB data out, spikes at lunch and dinner..."
            className="cw-input flex-1 text-xs"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shrink-0 disabled:opacity-60"
          >
            {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Prefill Form
          </button>
        </div>
        {aiNote && (
          <p
            className={`text-xs ${
              aiNote.kind === 'err'
                ? 'text-red-600 dark:text-red-400'
                : aiNote.kind === 'ok'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {aiNote.text}
          </p>
        )}
      </form>

      {(validationError || saveError) && (
        <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{validationError || saveError}</span>
        </div>
      )}

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Left: Form Inputs */}
        <div className="xl:col-span-8 space-y-5">
          {/* Templates */}
          <div className="cw-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              1. Select a Traffic Template
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {WORKLOAD_TEMPLATES.map((tpl) => {
                const active = workload.workloadType === tpl.workloadType && workload.name === tpl.workload.name;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setWorkload(tpl.workload)}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 ring-1 ring-brand-500'
                        : 'border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-slate-900 dark:text-white">
                        {tpl.label}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {tpl.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {tpl.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Details */}
          <div className="cw-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              2. Workload Details &amp; Requirements
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="w-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Workload Name *
                </label>
                <input
                  id="w-name"
                  type="text"
                  value={workload.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  maxLength={100}
                  className="cw-input"
                  placeholder="e.g. ABES Incubation App"
                />
              </div>
              <div>
                <label htmlFor="w-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Workload Type *
                </label>
                <select
                  id="w-type"
                  value={workload.workloadType}
                  onChange={(e) => updateField('workloadType', e.target.value as WorkloadType)}
                  className="cw-input"
                >
                  {WORKLOAD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="w-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Description <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="w-desc"
                type="text"
                value={workload.description ?? ''}
                onChange={(e) => updateField('description', e.target.value)}
                maxLength={500}
                className="cw-input"
                placeholder="Brief context for teammates reviewing this scenario"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="w-users" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Number of Users *
                </label>
                <input
                  id="w-users"
                  type="number"
                  min={1}
                  max={1_000_000}
                  value={workload.users}
                  onChange={(e) =>
                    updateField('users', Math.max(1, Math.round(Number(e.target.value) || 1)))
                  }
                  className="cw-input tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="w-storage" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Storage Required (GB) *
                </label>
                <input
                  id="w-storage"
                  type="number"
                  min={0}
                  max={1_000_000}
                  value={workload.storageGb}
                  onChange={(e) =>
                    updateField('storageGb', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="cw-input tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="w-egress" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Data Transfer Out (GB/mo) *
                </label>
                <input
                  id="w-egress"
                  type="number"
                  min={0}
                  max={1_000_000}
                  value={workload.dataOutGb}
                  onChange={(e) =>
                    updateField('dataOutGb', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="cw-input tabular-nums"
                />
              </div>
            </div>

            {/* Yes/No Control & Residency Toggles */}
            <div className="grid sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  OS-level control needed?
                </p>
                <div className="flex gap-1.5">
                  {([true, false] as const).map((flag) => (
                    <button
                      key={String(flag)}
                      type="button"
                      onClick={() => updateField('osControlRequired', flag)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        workload.osControlRequired === flag
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-slate-50 dark:bg-navy-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {flag ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Data must stay on campus?
                </p>
                <div className="flex gap-1.5">
                  {([true, false] as const).map((flag) => (
                    <button
                      key={String(flag)}
                      type="button"
                      onClick={() => updateField('dataOnCampus', flag)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        workload.dataOnCampus === flag
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-slate-50 dark:bg-navy-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {flag ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Shared college consortium?
                </p>
                <div className="flex gap-1.5">
                  {([true, false] as const).map((flag) => (
                    <button
                      key={String(flag)}
                      type="button"
                      onClick={() => updateField('sharedConsortium', flag)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        Boolean(workload.sharedConsortium) === flag
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-slate-50 dark:bg-navy-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {flag ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 24-Hour Traffic Curve */}
          <div className="cw-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  3. 24-Hour Traffic Curve (requests/second)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  All 24 hourly values (00:00 to 23:00) drive cost &amp; elasticity calculations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCsvDraft(workload.trafficCurve.join(', '));
                  setCsvError(null);
                  setShowCsv((v) => !v);
                }}
                className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
              >
                {showCsv ? 'Hide CSV' : 'Paste 24 CSV values'}
              </button>
            </div>

            {showCsv && (
              <div className="rounded-lg bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <textarea
                  rows={2}
                  value={csvDraft}
                  onChange={(e) => setCsvDraft(e.target.value)}
                  className="cw-input font-mono text-xs"
                  placeholder="10, 8, 6, ... (24 numbers)"
                />
                {csvError && <p className="text-xs text-red-600 dark:text-red-400">{csvError}</p>}
                <button
                  type="button"
                  onClick={applyCsv}
                  className="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Apply Values
                </button>
              </div>
            )}

            {/* Mini visual traffic bars */}
            <div className="h-24 flex items-end gap-1 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 px-3 pt-4 pb-2">
              {workload.trafficCurve.map((val, h) => (
                <div key={h} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                  <div
                    title={`${formatHour(h)}: ${val} req/s`}
                    className="w-full rounded-t bg-brand-600/80 dark:bg-brand-500/85 group-hover:bg-brand-700 transition-all"
                    style={{ height: `${Math.max(4, Math.round((val / maxTraffic) * 100))}%` }}
                  />
                </div>
              ))}
            </div>

            {/* Editable 24-hour grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {workload.trafficCurve.map((val, h) => (
                <label
                  key={h}
                  className="flex flex-col rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-950 px-2.5 py-1.5"
                >
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {formatHour(h)}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100_000}
                    value={val}
                    aria-label={`Traffic at ${formatHour(h)} in req/s`}
                    onChange={(e) => updateHour(h, e.target.value)}
                    className="bg-transparent text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live Preview & Recommendation Summary */}
        <div className="xl:col-span-4 space-y-4 xl:sticky xl:top-6">
          <div className="rounded-xl bg-gradient-to-br from-navy-900 to-brand-800 text-white p-5 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                Live Recommendation
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-white/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-blue-200">Service</div>
                <div className="text-xl font-bold mt-0.5">{estimate.recommendation.serviceModel}</div>
                <div className="text-[10px] font-mono text-blue-200">
                  Rule {estimate.recommendation.serviceRuleId}
                </div>
              </div>
              <div className="rounded-lg bg-white/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-blue-200">Deployment</div>
                <div className="text-xl font-bold mt-0.5">
                  {estimate.recommendation.deploymentModel}
                </div>
                <div className="text-[10px] font-mono text-blue-200">
                  Rule {estimate.recommendation.deploymentRuleId}
                </div>
              </div>
            </div>

            <div className="text-xs text-blue-100 leading-relaxed space-y-2 border-t border-white/15 pt-3">
              <p>
                <strong className="text-white">Why {estimate.recommendation.serviceModel}:</strong>{' '}
                {estimate.recommendation.serviceReason}
              </p>
              <p>
                <strong className="text-white">
                  Why {estimate.recommendation.deploymentModel}:
                </strong>{' '}
                {estimate.recommendation.deploymentReason}
              </p>
            </div>
          </div>

          <div className="cw-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Workload Summary Preview
            </h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Peak Traffic</dt>
                <dd className="font-semibold tabular-nums">
                  {estimate.stats.peakRps} req/s ({estimate.stats.peakHourLabel})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Peak / Avg Ratio</dt>
                <dd className="font-semibold tabular-nums">{estimate.stats.peakToAvgRatio}×</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Lowest Cloud Option</dt>
                <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatInr(
                    estimate.costOptions.find((o) => o.isCheapest)?.totalMonthlyInr ?? 0
                  )}
                  /mo
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Elastic Savings vs Peak</dt>
                <dd className="font-semibold tabular-nums">
                  {formatInr(estimate.elasticity.moneySavedMonthlyInr)}/mo
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">SLA Breach Hours (1h delay)</dt>
                <dd
                  className={`font-semibold tabular-nums ${
                    estimate.elasticity.slaBreachCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'
                  }`}
                >
                  {estimate.elasticity.slaBreachCount} hour(s)
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <Link
                href="/cost-comparison"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-brand-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-brand-700"
              >
                Open Cost Comparison
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/simulator"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Open Elasticity Simulator
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
