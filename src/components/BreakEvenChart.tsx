'use client';

import { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInr, formatShortInr } from '@/lib/format';
import type { BreakEvenAnalysis } from '@/types/cloudwise';

type CloudKey =
  | 'onDemandIaasCumulativeInr'
  | 'reservedIaasCumulativeInr'
  | 'mixedIaasCumulativeInr'
  | 'paasCumulativeInr'
  | 'saasCumulativeInr';

const OPTIONS: {
  key: CloudKey;
  label: string;
  color: string;
  beKey: keyof BreakEvenAnalysis['breakEvenMonths'];
}[] = [
  { key: 'onDemandIaasCumulativeInr', label: 'On-Demand IaaS', color: '#2563eb', beKey: 'vsOnDemandIaas' },
  { key: 'mixedIaasCumulativeInr', label: 'Mixed IaaS', color: '#7c3aed', beKey: 'vsMixedIaas' },
  { key: 'reservedIaasCumulativeInr', label: 'Reserved IaaS', color: '#0ea5e9', beKey: 'vsReservedIaas' },
  { key: 'paasCumulativeInr', label: 'PaaS', color: '#10b981', beKey: 'vsPaas' },
  { key: 'saasCumulativeInr', label: 'SaaS', color: '#f59e0b', beKey: 'vsSaas' },
];

export function BreakEvenChart({ breakEven }: { breakEven: BreakEvenAnalysis }) {
  const [selectedKey, setSelectedKey] = useState<CloudKey>('onDemandIaasCumulativeInr');
  const active = OPTIONS.find((o) => o.key === selectedKey) ?? OPTIONS[0];
  const beMonth = breakEven.breakEvenMonths[active.beKey];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedKey(opt.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                selectedKey === opt.key
                  ? 'bg-navy-900 text-white border-navy-900 dark:bg-brand-600 dark:border-brand-600'
                  : 'bg-white dark:bg-navy-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-medium">
          {beMonth !== null ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums">
              On-premise breaks even at <strong>Month {beMonth}</strong>
              {beMonth > 48 ? ' (beyond 48m view)' : ''}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Cloud stays cheaper indefinitely
            </span>
          )}
        </div>
      </div>

      <div className="w-full h-[290px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={breakEven.points} margin={{ top: 12, right: 20, left: 6, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} vertical={false} />
            <XAxis
              dataKey="monthLabel"
              interval={5}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tickFormatter={(v) => formatShortInr(Number(v))}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              width={68}
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatInr(value), name]}
              labelFormatter={(label) => `Month ${String(label).replace('M', '')}`}
              contentStyle={{
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                backgroundColor: 'rgba(15, 23, 42, 0.96)',
                color: '#f8fafc',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#e2e8f0' }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Line
              type="monotone"
              dataKey="onPremiseCumulativeInr"
              name={`On-Premise (${breakEven.serversRequired} server${breakEven.serversRequired > 1 ? 's' : ''})`}
              stroke="#dc2626"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey={active.key}
              name={active.label}
              stroke={active.color}
              strokeWidth={2.5}
              dot={false}
            />
            {beMonth !== null && beMonth <= 48 && (
              <ReferenceLine
                x={`M${beMonth}`}
                stroke="#6366f1"
                strokeDasharray="4 4"
                label={{
                  value: `BE: M${beMonth}`,
                  position: 'top',
                  fill: '#6366f1',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
