import type { AssetStatus } from '../types';

const STATUS_MAP: Record<AssetStatus, { label: string; classes: string; dot: string }> = {
  assigned: {
    label: 'Zimmetli',
    classes: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900',
    dot: 'bg-blue-500'
  },
  available: {
    label: 'Depoda',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
    dot: 'bg-emerald-500'
  },
  maintenance: {
    label: 'Serviste',
    classes: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
    dot: 'bg-amber-500'
  },
  retired: {
    label: 'Hurda',
    classes: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
    dot: 'bg-zinc-400'
  },
  lost: {
    label: 'Kayıp / Çalıntı',
    classes: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
    dot: 'bg-rose-500'
  }
};

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  const cfg = STATUS_MAP[status] ?? STATUS_MAP.available;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: 'low' | 'normal' | 'high' }) {
  if (priority === 'high') {
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900">
        Yüksek Öncelik
      </span>
    );
  }
  if (priority === 'low') {
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
        Düşük
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
      Normal
    </span>
  );
}
