import Link from 'next/link';
import { Database, ExternalLink } from 'lucide-react';

interface DbNoticeProps {
  message: string;
}

export function DbNotice({ message }: DbNoticeProps) {
  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-sm text-amber-900 dark:text-amber-200">
      <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
        <Database className="h-4.5 w-4.5" />
      </div>
      <div className="flex-1 space-y-0.5">
        <p className="font-semibold">Cloud Database Notice (Neon PostgreSQL)</p>
        <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">{message}</p>
      </div>
      <Link
        href="/about"
        className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white dark:bg-navy-900 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100/60"
      >
        Setup Info
        <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}
