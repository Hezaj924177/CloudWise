'use client';

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ElasticityHourPoint } from '@/types/cloudwise';

interface ElasticityChartProps {
  hourly: ElasticityHourPoint[];
}

export function ElasticityChart({ hourly }: ElasticityChartProps) {
  const breachPoints = hourly.filter((pt) => pt.isSlaBreach);

  return (
    <div className="w-full h-[330px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={hourly} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fontSize: 10.5, fill: '#64748b' }}
            interval={1}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            width={40}
            label={{
              value: 'Instances',
              angle: -90,
              position: 'insideLeft',
              style: { fontSize: 11, fill: '#64748b' },
              offset: 10,
            }}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const pt = payload[0].payload as ElasticityHourPoint;
              return (
                <div className="bg-slate-900 text-slate-100 border border-slate-700 rounded-xl shadow-xl p-3 text-xs space-y-1">
                  <div className="font-bold flex items-center justify-between gap-4">
                    <span>Hour {pt.hourLabel}</span>
                    {pt.isSlaBreach ? (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40">
                        SLA BREACH
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        HEALTHY
                      </span>
                    )}
                  </div>
                  <div className="tabular-nums text-slate-300">
                    Traffic: <strong className="text-white">{pt.rps} req/s</strong>
                  </div>
                  <div className="tabular-nums text-blue-300">
                    Required instances: <strong>{pt.neededInstances}</strong>
                  </div>
                  <div className="tabular-nums text-emerald-300">
                    Available elastic: <strong>{pt.activeInstances}</strong>
                  </div>
                  <div className="tabular-nums text-slate-400">
                    Fixed peak: <strong>{pt.fixedPeakInstances}</strong>
                  </div>
                  {pt.isSlaBreach && (
                    <div className="pt-1 border-t border-red-500/30 text-red-300 font-medium tabular-nums">
                      Deficit: {pt.deficitInstances} instance(s) · Served:{' '}
                      {pt.servedCapacityRps} req/s
                    </div>
                  )}
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Area
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak Provisioning"
            fill="#94a3b8"
            fillOpacity={0.14}
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <Line
            type="stepAfter"
            dataKey="neededInstances"
            name="Required Instances"
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={{ r: 2.5, fill: '#2563eb' }}
          />
          <Line
            type="stepAfter"
            dataKey="activeInstances"
            name="Actual Elastic (w/ 1h Delay)"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
          />
          {breachPoints.map((pt) => (
            <ReferenceDot
              key={pt.hour}
              x={pt.hourLabel}
              y={pt.activeInstances}
              r={5.5}
              fill="#ef4444"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
