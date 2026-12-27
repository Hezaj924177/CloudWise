'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cloud,
  FolderKanban,
  GitCompareArrows,
  Info,
  LayoutDashboard,
  Menu,
  Moon,
  SlidersHorizontal,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { APP_METADATA, SYSTEM_PARAMETERS } from '@/config/cloudConfig';
import { useTheme } from './ThemeProvider';

const SIDEBAR_LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/workload', label: 'Workload Input', icon: SlidersHorizontal },
  { href: '/cost-comparison', label: 'Cost Comparison', icon: BarChart3 },
  { href: '/simulator', label: 'Elasticity Simulator', icon: Zap },
  { href: '/scenarios', label: 'Saved Scenarios', icon: FolderKanban },
  { href: '/compare', label: 'Compare Scenarios', icon: GitCompareArrows },
  { href: '/how-we-decide', label: 'How We Decide', icon: BookOpen },
  { href: '/about', label: 'About', icon: Info },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Render full-width clean marketing layout on the Landing Page (/)
  if (pathname === '/') {
    return <>{children}</>;
  }

  const isActive = (href: string) =>
    href === '/scenarios'
      ? pathname === '/scenarios' || pathname.startsWith('/scenario/')
      : pathname === href || pathname.startsWith(`${href}/`);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-brand-600 to-navy-900 text-white flex items-center justify-center shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-slate-900 dark:text-white tracking-tight text-[15px]">
              {APP_METADATA.projectName}
            </div>
            <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              ABES Cloud · P2
            </div>
          </div>
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_LINKS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 border border-brand-200/70 dark:border-brand-700/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-brand-600 dark:text-brand-400' : ''}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
        <div className="rounded-lg bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
          <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
            <span>System Config</span>
            <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
              LIVE
            </span>
          </div>
          <div className="tabular-nums font-mono text-[10.5px] leading-relaxed">
            Util: {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% · Min:{' '}
            {SYSTEM_PARAMETERS.minInstances} · Delay: {SYSTEM_PARAMETERS.scaleUpDelayHours}h
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle dark mode"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          <a
            href="/api/health"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-[11px] font-mono font-medium hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
            title="Inspect /api/health endpoint"
          >
            <Activity className="h-3.5 w-3.5" />
            <span>health</span>
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-navy-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-navy-900 border-r border-slate-200 dark:border-slate-800 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-white dark:bg-navy-900 border-r border-slate-200 dark:border-slate-800 h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-white/95 dark:bg-navy-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
            <Cloud className="h-4 w-4 text-brand-600" />
            {APP_METADATA.projectName}
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 -mr-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <strong className="text-slate-700 dark:text-slate-300">CloudWise</strong> · Problem 2 ·
            ABES Cloud Hackathon 2026 (25VA302). All costs are simulated.
          </span>
          <span className="font-mono text-[11px] tabular-nums">
            Target util {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% · Min{' '}
            {SYSTEM_PARAMETERS.minInstances} · Delay {SYSTEM_PARAMETERS.scaleUpDelayHours}h ·{' '}
            {SYSTEM_PARAMETERS.hoursPerMonth}h/mo
          </span>
        </footer>
      </div>
    </div>
  );
}
