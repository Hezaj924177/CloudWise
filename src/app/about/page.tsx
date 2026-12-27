import { APP_METADATA, RATE_CARD, SYSTEM_PARAMETERS } from '@/config/cloudConfig';
import { formatInr } from '@/lib/format';

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          About {APP_METADATA.projectName}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {APP_METADATA.tagline} — ABES Cloud Hackathon 2026 · Problem {APP_METADATA.problemNumber} ({APP_METADATA.courseCode})
        </p>
      </div>

      <div className="cw-card p-5 space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <p>
          <strong>CloudWise</strong> helps student founders and startups—like those in the ABES
          incubation cell—make data-backed cloud decisions. It recommends the right service model
          (IaaS, PaaS, SaaS) and deployment model (Public, Private, Hybrid, Community), compares
          monthly costs across five infrastructure strategies plus a Mixed Reserved/On-Demand
          optimizer, and simulates 24-hour elastic scaling with a realistic 1-hour boot delay.
        </p>
        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          <strong>Disclaimer:</strong> All pricing comes from the fictional ABES Cloud rate card
          provided for the hackathon. No real cloud infrastructure is provisioned and nothing is
          ever charged.
        </p>
      </div>

      {/* Central Config Rate Card Table */}
      <div className="cw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">ABES Cloud Rate Card (from cloudConfig.ts)</h2>
          <code className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            src/config/cloudConfig.ts
          </code>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-navy-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-3">Option</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {RATE_CARD.iaasVms.map((vm) => (
                <tr key={vm.id}>
                  <td className="px-5 py-3 font-medium">
                    {vm.name} ({vm.shortName})
                  </td>
                  <td className="px-5 py-3">₹{vm.hourlyRateInr} / hour</td>
                  <td className="px-5 py-3">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="px-5 py-3 font-medium">Reserved IaaS (any size)</td>
                <td className="px-5 py-3">
                  {Math.round(RATE_CARD.reservedIaasDiscount * 100)}% off, billed {SYSTEM_PARAMETERS.hoursPerMonth} hrs/month
                </td>
                <td className="px-5 py-3">Same as on-demand</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">{RATE_CARD.paas.name}</td>
                <td className="px-5 py-3">₹{RATE_CARD.paas.hourlyRateInr} / hour</td>
                <td className="px-5 py-3">{RATE_CARD.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">{RATE_CARD.saas.name}</td>
                <td className="px-5 py-3">₹{RATE_CARD.saas.monthlyPerUserInr} / user / month</td>
                <td className="px-5 py-3">Unlimited</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">{RATE_CARD.onPremise.name}</td>
                <td className="px-5 py-3">
                  {formatInr(RATE_CARD.onPremise.oneTimeCostInr)} over {RATE_CARD.onPremise.amortizationMonths} mo + {formatInr(RATE_CARD.onPremise.monthlyPowerAndUpkeepInr)}/mo
                </td>
                <td className="px-5 py-3">{RATE_CARD.onPremise.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">Storage</td>
                <td className="px-5 py-3">₹{RATE_CARD.storagePerGbMonthInr} / GB-month</td>
                <td className="px-5 py-3">—</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">Data Transfer Out</td>
                <td className="px-5 py-3">₹{RATE_CARD.dataTransferOutPerGbInr} / GB</td>
                <td className="px-5 py-3">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Zero-Cost Cloud Stack */}
      <div className="cw-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Zero-Cost Technical Stack</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            ['Frontend', 'Next.js App Router + Tailwind + Recharts', 'Vercel Hobby (Free)', 'PaaS'],
            ['Backend API', 'Next.js Route Handlers (Node.js)', 'Vercel Serverless Functions', 'PaaS / FaaS'],
            ['Database', 'PostgreSQL + Prisma ORM', 'Neon Free Tier (1 GB)', 'DBaaS / PaaS'],
            ['Source Control', 'Git + GitHub Public Repository', 'GitHub Free', 'SaaS'],
          ].map(([layer, tech, host, model]) => (
            <div key={layer} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-950 p-3 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                {layer} · {model}
              </div>
              <div className="font-semibold text-slate-900 dark:text-white">{tech}</div>
              <div className="text-slate-500">{host}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
