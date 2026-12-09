import { History } from 'lucide-react';
import type { ActivityLog } from '../types';

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  asset_create: { label: 'Yeni Demirbaş', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' },
  asset_update: { label: 'Güncelleme', color: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' },
  assign: { label: 'Zimmet', color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' },
  return: { label: 'İade', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
  stock_in: { label: 'Stok Girişi', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
  stock_out: { label: 'Stok Çıkışı', color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' },
  maintenance_open: { label: 'Servis Açıldı', color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
  maintenance_done: { label: 'Servis Bitti', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
  employee_create: { label: 'Yeni Personel', color: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300' },
  settings_update: { label: 'Ayarlar', color: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' }
};

export function LogsPage({ logs }: { logs: ActivityLog[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
          Denetim Kaydı (Audit Log)
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Tüm zimmet, stok, bakım ve sistem değişikliklerinin zaman damgalı geçmişi
        </p>
      </div>

      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden">
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {logs.map((log) => {
            const meta = ACTION_LABELS[log.action_type] ?? {
              label: log.action_type,
              color: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
            };
            return (
              <div
                key={log.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${meta.color}`}
                  >
                    {meta.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-zinc-700 dark:text-zinc-300 shrink-0">
                    {log.entity_name}
                  </span>
                  <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate">
                    {log.description}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400 whitespace-nowrap tabular-nums shrink-0">
                  {log.actor} · {log.created_at}
                </div>
              </div>
            );
          })}
          {logs.length === 0 && (
            <div className="p-10 text-center text-zinc-400 text-xs flex flex-col items-center gap-2">
              <History className="w-5 h-5" />
              Henüz kayıt yok.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
