import {
  DEPLOYMENT_MODEL_RULES,
  SERVICE_MODEL_RULES,
} from '@/calculations/recommendationEngine';
import { RATE_CARD, SYSTEM_PARAMETERS } from '@/config/cloudConfig';

export default function HowWeDecidePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          How We Decide
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Every recommendation rule, cost formula, elasticity assumption, and cloud computing concept
          used inside CloudWise — written plainly so anyone can verify and explain it.
        </p>
      </div>

      {/* Service Model Rules */}
      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">Service Model Decision Rules (First Match Wins)</h2>
          <p className="text-xs text-slate-500">
            Defined in <code>src/calculations/recommendationEngine.ts</code>
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {SERVICE_MODEL_RULES.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3 font-mono font-bold text-brand-700 dark:text-brand-400">
                    {rule.id}
                  </td>
                  <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{rule.condition}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-700">
                      {rule.result}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                    {rule.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deployment Model Rules */}
      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">Deployment Model Decision Rules (First Match Wins)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {DEPLOYMENT_MODEL_RULES.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3 font-mono font-bold text-indigo-700 dark:text-indigo-400">
                    {rule.id}
                  </td>
                  <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{rule.condition}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
                      {rule.result}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                    {rule.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cost & Elasticity Formulas */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="cw-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Cost Calculation Formulas</h2>
          <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              <strong className="text-slate-900 dark:text-white">Storage:</strong>{' '}
              <code>storageGb × ₹{RATE_CARD.storagePerGbMonthInr}</code> per month.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Data Transfer Out:</strong>{' '}
              <code>dataOutGb × ₹{RATE_CARD.dataTransferOutPerGbInr}</code> per month.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">On-Demand IaaS:</strong>{' '}
              <code>sum(hourlyInstancesNeeded) × {SYSTEM_PARAMETERS.daysPerMonth} days × hourlyRate</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Reserved IaaS:</strong>{' '}
              <code>peakInstances × {SYSTEM_PARAMETERS.hoursPerMonth} hrs × hourlyRate × (1 − {RATE_CARD.reservedIaasDiscount})</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">PaaS:</strong>{' '}
              <code>sum(hourlyInstancesNeeded @ {RATE_CARD.paas.capacityRps} req/s) × 30 × ₹{RATE_CARD.paas.hourlyRateInr}</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">SaaS:</strong>{' '}
              <code>users × ₹{RATE_CARD.saas.monthlyPerUserInr}</code> per month (unlimited req/s).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">On-Premise:</strong>{' '}
              <code>servers × (₹2,40,000 ÷ {RATE_CARD.onPremise.amortizationMonths} + ₹{RATE_CARD.onPremise.monthlyPowerAndUpkeepInr})</code>.
            </li>
          </ul>
        </div>

        <div className="cw-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Elasticity &amp; Scale-Up Delay</h2>
          <p className="font-mono text-xs bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-slate-900 dark:text-slate-100">
            instances(h) = max({SYSTEM_PARAMETERS.minInstances}, ceil(rps(h) ÷ (capacity ×{' '}
            {SYSTEM_PARAMETERS.targetUtilisation})))
          </p>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              <strong>Target utilisation ({Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}%):</strong>{' '}
              A 100 req/s VM safely serves 70 req/s before autoscaling adds another VM.
            </li>
            <li>
              <strong>Scale-up delay ({SYSTEM_PARAMETERS.scaleUpDelayHours} hr):</strong>{' '}
              When demand jumps suddenly, new instances boot for 1 hour before handling traffic — causing an SLA breach during that hour.
            </li>
            <li>
              <strong>Over-provisioning waste %:</strong>{' '}
              <code>((fixedPeakHours − elasticHours) ÷ fixedPeakHours) × 100</code>.
            </li>
          </ul>
        </div>
      </div>

      {/* Cloud Concepts Tested */}
      <div className="cw-card p-5 space-y-4">
        <h2 className="text-base font-semibold">Cloud Computing Concepts (Units 1–3)</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {[
            ['IaaS vs PaaS vs SaaS', 'IaaS provides raw virtual machines (root OS access); PaaS manages runtime & scaling; SaaS delivers ready-to-use software per user.'],
            ['Public / Private / Hybrid / Community', 'Public shares provider infrastructure; Private stays dedicated on campus; Hybrid combines both; Community serves partner organizations together.'],
            ['Measured Service', 'Every VM-hour, GB of storage, and GB of egress is metered accurately to calculate transparent monthly bills.'],
            ['Pay-as-you-go', 'Instead of paying ₹2,40,000 upfront per server, startups pay only for hourly compute actually consumed.'],
            ['On-Demand Provisioning', 'Capacity can be requested automatically without waiting weeks to buy and rack physical hardware.'],
            ['Over-Provisioning', 'Running peak capacity during quiet hours wastes money — shown directly in our waste percentage KPI.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-lg bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-1">
              <div className="font-semibold text-slate-900 dark:text-white">{title}</div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
