import { useState } from 'react';
import { CheckCircle2, Plus, Wrench } from 'lucide-react';
import type { Asset, MaintenanceRecord } from '../types';
import { api, formatTRY } from '../api';
import { PriorityBadge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function MaintenancePage({
  records,
  assets,
  isAdmin = false,
  onRefresh,
  onOpenAsset
}: {
  records: MaintenanceRecord[];
  assets: Asset[];
  isAdmin?: boolean;
  onRefresh: () => Promise<void>;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<MaintenanceRecord | null>(null);
  const [finalCost, setFinalCost] = useState('0');
  const [completeNote, setCompleteNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    asset_id: '',
    issue: '',
    priority: 'normal' as 'low' | 'normal' | 'high',
    vendor: '',
    cost: '',
    notes: ''
  });

  const eligibleAssets = assets.filter((a) => a.status !== 'maintenance' && a.status !== 'retired');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createMaintenance({
        asset_id: Number(form.asset_id),
        issue: form.issue,
        priority: form.priority,
        vendor: form.vendor,
        cost: Number(form.cost) || 0,
        notes: form.notes
      });
      setOpen(false);
      setForm({ asset_id: '', issue: '', priority: 'normal', vendor: '', cost: '', notes: '' });
      notify('success', 'Servis kaydı açıldı', 'Demirbaş otomatik olarak Serviste durumuna geçti.');
      await onRefresh();
    } catch (err) {
      notify('error', 'Hata', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleCompleteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!completeTarget) return;
    setSaving(true);
    try {
      await api.completeMaintenance(completeTarget.id, {
        cost: Number(finalCost) || 0,
        notes: completeNote
      });
      notify(
        'success',
        'Bakım tamamlandı',
        `${completeTarget.asset_code} tekrar aktif kullanıma alındı.`
      );
      setCompleteTarget(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Bakım & Servis Yönetimi
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Yetkili servis takibi, arıza önceliklendirme ve toplam bakım maliyeti
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Servis Kaydı Aç
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {records.map((rec) => {
          const isDone = rec.status === 'completed';
          return (
            <div
              key={rec.id}
              className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onOpenAsset(rec.asset_id)}
                        className="font-mono text-xs font-bold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                      >
                        {rec.asset_code}
                      </button>
                      <PriorityBadge priority={rec.priority} />
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mt-1">
                      {rec.asset_name}
                    </h3>
                  </div>
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Tamamlandı
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900 shrink-0">
                      <Wrench className="w-3.5 h-3.5" />
                      Serviste
                    </span>
                  )}
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-3 bg-zinc-50 dark:bg-[#0F1419]/60 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800">
                  {rec.issue}
                </p>

                <div className="grid grid-cols-2 gap-2.5 text-xs mt-3.5">
                  <div>
                    <span className="text-[11px] text-zinc-400">Servis Firması</span>
                    <div className="font-semibold text-zinc-800 dark:text-zinc-200">{rec.vendor}</div>
                  </div>
                  {isAdmin && (
                    <div>
                      <span className="text-[11px] text-zinc-400">Servis Maliyeti</span>
                      <div className="font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                        {formatTRY(rec.cost)}
                      </div>
                    </div>
                  )}
                  <div>
                    <span className="text-[11px] text-zinc-400">Açılış / Kapanış</span>
                    <div className="text-zinc-600 dark:text-zinc-300 tabular-nums">
                      {rec.opened_date} → {rec.completed_date || 'Açık'}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-400">Şube</span>
                    <div className="text-zinc-600 dark:text-zinc-300">{rec.asset_branch}</div>
                  </div>
                </div>

                {rec.notes && (
                  <p className="text-[11px] text-zinc-400 mt-3 italic">Not: {rec.notes}</p>
                )}
              </div>

              {isAdmin && !isDone && (
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                  <button
                    onClick={() => {
                      setFinalCost(String(rec.cost || 0));
                      setCompleteNote('');
                      setCompleteTarget(rec);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Bakımı Tamamla
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create Maintenance Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Servis / Arıza Kaydı"
        subtitle="Seçilen demirbaş otomatik olarak 'Serviste' durumuna alınır"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Demirbaş *
              </label>
              <select
                required
                value={form.asset_id}
                onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                <option value="">Demirbaş seçiniz...</option>
                {eligibleAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name} ({a.branch})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Öncelik
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as 'low' | 'normal' | 'high' })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                <option value="low">Düşük</option>
                <option value="normal">Normal</option>
                <option value="high">Yüksek Öncelik</option>
              </select>
            </div>
            {isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Tahmini Maliyet (₺)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.cost}
                  onChange={(e) => setForm({ ...form, cost: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
            )}
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Servis Firması *
              </label>
              <input
                required
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                placeholder="Örn: Apple Yetkili Servis / Dell ProSupport"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Arıza / Bakım Açıklaması *
              </label>
              <textarea
                required
                rows={2}
                value={form.issue}
                onChange={(e) => setForm({ ...form, issue: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              disabled={saving}
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] cursor-pointer"
            >
              Kaydı Oluştur
            </button>
          </div>
        </form>
      </Modal>

      {/* Complete Maintenance Modal (No window.prompt!) */}
      <Modal
        open={!!completeTarget}
        onClose={() => setCompleteTarget(null)}
        title="Servis & Bakımı Tamamla"
        subtitle={completeTarget ? `${completeTarget.asset_code} — ${completeTarget.asset_name}` : ''}
        size="sm"
      >
        <form onSubmit={handleCompleteSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Kesinleşen Servis Maliyeti (₺)
            </label>
            <input
              type="number"
              min="0"
              required
              value={finalCost}
              onChange={(e) => setFinalCost(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Servis Kapanış Notu
            </label>
            <textarea
              rows={2}
              value={completeNote}
              onChange={(e) => setCompleteNote(e.target.value)}
              placeholder="Değişen parça, fatura no veya test sonucu..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCompleteTarget(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              disabled={saving}
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
            >
              Tamamla ve Kullanıma Al
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
