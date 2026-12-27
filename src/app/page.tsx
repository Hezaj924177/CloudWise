import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Cloud,
  Cpu,
  Globe,
  Layers,
  Lock,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { APP_METADATA, RATE_CARD } from '@/config/cloudConfig';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Top Marketing Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-navy-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-brand-600 to-navy-900 text-white flex items-center justify-center shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white">
                {APP_METADATA.projectName}
              </span>
              <span className="hidden sm:block text-[10px] text-slate-500 dark:text-slate-400">
                {APP_METADATA.tagline}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link href="/dashboard" className="hover:text-brand-600 dark:hover:text-brand-400">
              Dashboard
            </Link>
            <Link href="/cost-comparison" className="hover:text-brand-600 dark:hover:text-brand-400">
              Cost Advisor
            </Link>
            <Link href="/simulator" className="hover:text-brand-600 dark:hover:text-brand-400">
              Simulator
            </Link>
            <Link href="/how-we-decide" className="hover:text-brand-600 dark:hover:text-brand-400">
              How We Decide
            </Link>
            <Link href="/about" className="hover:text-brand-600 dark:hover:text-brand-400">
              About
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Open Console
            </Link>
            <Link
              href="/workload"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-900 via-navy-900 to-navy-950 text-white">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #3b82f6 0%, transparent 45%), radial-gradient(circle at 80% 30%, #0ea5e9 0%, transparent 40%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-blue-200 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              ABES Cloud Hackathon 2026 · Problem 2
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              {APP_METADATA.headline}
            </h1>
            <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
              CloudWise helps startups evaluate IaaS, PaaS, SaaS, and on-premise deployments using
              transparent decision rules, the ABES Cloud rate card, and a 24-hour elastic scaling
              simulator — with zero real billing.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/workload"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm shadow-lg shadow-brand-900/40 transition-colors"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/simulator"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-colors"
              >
                Try Elasticity Simulator
              </Link>
              <Link
                href="/how-we-decide"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-slate-300 hover:text-white text-sm font-medium transition-colors"
              >
                <BookOpen className="h-4 w-4" />
                See Decision Rules
              </Link>
            </div>
          </div>

          {/* Snapshot metrics bar */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Target Utilisation', value: '70%', sub: 'Per running instance' },
              { label: 'Scale-Up Delay', value: '1 Hour', sub: 'Models real SLA risk' },
              { label: 'Pricing Tiers', value: '5 + Mixed', sub: 'IaaS, PaaS, SaaS, On-Prem' },
              { label: 'Monthly Billing', value: '720 hrs', sub: '30-day simulated month' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-white/5 border border-white/10 px-4 py-3.5 backdrop-blur-sm"
              >
                <div className="text-xs font-medium text-slate-400">{stat.label}</div>
                <div className="mt-1 text-2xl font-bold text-white tabular-nums">{stat.value}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Everything a startup needs before picking a cloud
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            Built directly on Fundamental Cloud Computing (25VA302) concepts — on-demand
            provisioning, elasticity, measured service, and pay-as-you-go economics.
          </p>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: SlidersHorizontal,
              title: 'Workload Modeling & Templates',
              desc: 'Enter custom 24-hour traffic curves or pick templates like College ERP, Food Delivery, E-commerce, and LMS.',
            },
            {
              icon: ShieldCheck,
              title: 'Transparent Rule Engine',
              desc: 'Recommends IaaS/PaaS/SaaS and Public/Private/Hybrid/Community with auditable rule IDs shown on How We Decide.',
            },
            {
              icon: BarChart3,
              title: '5-Way Cost Comparison',
              desc: `Breaks down compute, storage (₹${RATE_CARD.storagePerGbMonthInr}/GB), and egress (₹${RATE_CARD.dataTransferOutPerGbInr}/GB) across on-demand, reserved, PaaS, SaaS, and on-prem.`,
            },
            {
              icon: Zap,
              title: 'Elasticity & SLA Simulator',
              desc: 'Visualizes hourly instance scaling vs fixed peak provisioning, waste %, savings, and 1-hour scale-up delay SLA breaches.',
            },
            {
              icon: Sparkles,
              title: 'Mixed Plan & Break-Even Bonus',
              desc: 'Automatically finds the cheapest blend of reserved base + on-demand peak VMs and plots on-prem break-even month.',
            },
            {
              icon: Cloud,
              title: 'Cloud Persistence & Share Links',
              desc: 'Saves scenarios in Neon PostgreSQL with Prisma ORM so every team member can open /scenario/{id} or compare two.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="cw-card p-6 hover:shadow-card-hover transition-shadow"
              >
                <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-900/40 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-base text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white dark:bg-navy-900 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center">
            How CloudWise Works
          </h2>
          <div className="mt-10 grid md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Describe Workload', body: 'Set users, storage, data-out, OS control, campus residency, and 24 hourly req/s values.' },
              { step: '02', title: 'Run Rule Engine', body: 'Evaluate transparent S1–S6 service rules and D1–D6 deployment rules from your inputs.' },
              { step: '03', title: 'Compare Costs & Scaling', body: 'Inspect monthly compute/storage/egress stacks, mixed plans, and SLA breach hours.' },
              { step: '04', title: 'Save, Share & Export', body: 'Persist to Neon PostgreSQL, share /scenario/[id], compare side-by-side, or export PDF.' },
            ].map((item) => (
              <div key={item.step} className="relative p-5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
                <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Models & Deployment Models */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-14">
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Cloud Service Models</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                icon: Cpu,
                title: 'IaaS — Infrastructure as a Service',
                badge: 'Full Control',
                desc: 'Rent virtual machines (Small/Medium/Large) with root OS access. Best when custom kernels, drivers, or campus-managed VMs are required.',
              },
              {
                icon: Layers,
                title: 'PaaS — Platform as a Service',
                badge: 'Developer Speed',
                desc: 'Deploy code without managing OS patching or servers. Scales one 150 req/s instance at a time for spiky web apps and APIs.',
              },
              {
                icon: Users,
                title: 'SaaS — Software as a Service',
                badge: 'Zero Ops',
                desc: `Ready-to-use software billed per user (₹${RATE_CARD.saas.monthlyPerUserInr}/user/mo). Often cheapest for small startup teams with low headcount.`,
              },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.title} className="cw-card p-6">
                  <div className="flex items-center justify-between mb-3">
                    <Icon className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {m.badge}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{m.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Cloud Deployment Models</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Globe, name: 'Public Cloud', desc: 'Shared multi-tenant provider infrastructure with pay-as-you-go elasticity and zero CapEx.' },
              { icon: Lock, name: 'Private Cloud', desc: 'Dedicated single-tenant or campus-hosted servers enforcing strict data residency.' },
              { icon: Network, name: 'Hybrid Cloud', desc: 'Sensitive records stay on campus while stateless peak traffic bursts to public cloud.' },
              { icon: Users, name: 'Community Cloud', desc: 'Shared infrastructure governed jointly by partner colleges or consortium members.' },
            ].map((d) => {
              const Icon = d.icon;
              return (
                <div key={d.name} className="cw-card p-5">
                  <Icon className="h-5 w-5 text-brand-600 dark:text-brand-400 mb-3" />
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{d.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {d.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-2xl bg-gradient-to-r from-navy-900 to-brand-700 text-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold">Ready to model your startup workload?</h2>
            <p className="mt-1 text-sm text-blue-100">
              Launch the advisor, test a template in seconds, and export a report for your team.
            </p>
          </div>
          <Link
            href="/workload"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-navy-900 font-bold text-sm hover:bg-blue-50 transition-colors"
          >
            Get Started Now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>
            <strong className="text-slate-800 dark:text-slate-200">CloudWise</strong> ·{' '}
            {APP_METADATA.tagline} · ABES Cloud Hackathon 2026 (Problem 2).
          </p>
          <p>All pricing uses the fictional ABES Cloud rate card. Nothing is really charged.</p>
        </div>
      </footer>
    </div>
  );
}
