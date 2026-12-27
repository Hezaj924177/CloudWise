'use client';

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
import { formatInr, formatShortInr } from '@/lib/format';
import type { CostBreakdownItem } from '@/types/cloudwise';

interface CostComparisonChartProps {
  options: CostBreakdownItem[];
}

export function CostComparisonChart({ options }: CostComparisonChartProps) {
  const data = options.map((opt) => ({
    name: opt.shortLabel,
    Compute: Math.round(opt.computeInr),
    Storage: Math.round(opt.storageInr),
    'Transfer Out': Math.round(opt.transferInr),
    total: Math.round(opt.totalMonthlyInr),
  }));

  return (
    <div className="w-full h-[310px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
          />
          <YAxis
            tickFormatter={(v) => formatShortInr(Number(v))}
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            width={66}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatInr(value), name]}
            contentStyle={{
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              backgroundColor: 'rgba(15, 23, 42, 0.96)',
              color: '#f8fafc',
              fontSize: '12px',
            }}
            labelStyle={{ fontWeight: 700, color: '#ffffff', marginBottom: 4 }}
            itemStyle={{ color: '#e2e8f0' }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Bar dataKey="Compute" stackId="cost" fill="#1d4ed8" />
          <Bar dataKey="Storage" stackId="cost" fill="#0ea5e9" />
          <Bar dataKey="Transfer Out" stackId="cost" fill="#f59e0b" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
