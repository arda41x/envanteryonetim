import { History } from 'lucide-react';
import type { ActivityLog } from '../types';

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  asset_create: { label: 'Yeni Demirbaş', color: 'bg-indigo-50 text-indigo-700' },
  asset_update: { label: 'Güncelleme', color: 'bg-slate-100 text-slate-700' },
  assign: { label: 'Zimmet Verildi', color: 'bg-blue-50 text-blue-700' },
  return: { label: 'Zimmet İadesi', color: 'bg-emerald-50 text-emerald-700' },
  stock_in: { label: 'Stok Girişi', color: 'bg-emerald-50 text-emerald-700' },
  stock_out: { label: 'Stok Çıkışı', color: 'bg-rose-50 text-rose-700' },
  maintenance_open: { label: 'Bakım Açıldı', color: 'bg-amber-50 text-amber-700' },
  maintenance_done: { label: 'Bakım Bitti', color: 'bg-emerald-50 text-emerald-700' },
  employee_create: { label: 'Yeni Personel', color: 'bg-purple-50 text-purple-700' }
};

export function LogsPage({ logs }: { logs: ActivityLog[] }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Hareket Geçmişi & Denetim Kaydı</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Sistemde yapılan tüm zimmet, stok, bakım ve kayıt değişikliklerinin tarihçeli dökümü
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {logs.map((log) => {
            const meta = ACTION_LABELS[log.action_type] ?? {
              label: log.action_type,
              color: 'bg-slate-100 text-slate-700'
            };
            return (
              <div
                key={log.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap ${meta.color}`}
                  >
                    {meta.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700 shrink-0">
                    {log.entity_name}
                  </span>
                  <span className="text-sm text-slate-700 truncate">{log.description}</span>
                </div>
                <div className="text-xs text-slate-400 whitespace-nowrap flex items-center gap-2 shrink-0">
                  <span>{log.actor}</span>
                  <span>·</span>
                  <span>{log.created_at}</span>
                </div>
              </div>
            );
          })}
          {logs.length === 0 && (
            <div className="p-10 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
              <History className="w-6 h-6" />
              Henüz işlem kaydı bulunmuyor.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
