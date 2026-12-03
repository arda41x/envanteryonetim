import type { AssetStatus } from '../types';

const STATUS_MAP: Record<AssetStatus, { label: string; classes: string; dot: string }> = {
  assigned: {
    label: 'Zimmetli',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500'
  },
  available: {
    label: 'Depoda / Müsait',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500'
  },
  maintenance: {
    label: 'Bakımda / Arızalı',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500'
  },
  retired: {
    label: 'Hurda / Kullanım Dışı',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400'
  }
};

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  const cfg = STATUS_MAP[status] ?? STATUS_MAP.available;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
