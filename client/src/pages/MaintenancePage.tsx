import { useState } from 'react';
import { CheckCircle2, Plus, Wrench } from 'lucide-react';
import type { Asset, MaintenanceRecord } from '../types';
import { api, formatTRY } from '../api';
import { Modal } from '../components/Modal';

export function MaintenancePage({
  records,
  assets,
  onRefresh
}: {
  records: MaintenanceRecord[];
  assets: Asset[];
  onRefresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    asset_id: '',
    issue: '',
    vendor: '',
    cost: '',
    notes: ''
  });

  const eligibleAssets = assets.filter((a) => a.status !== 'maintenance' && a.status !== 'retired');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.createMaintenance({
        asset_id: Number(form.asset_id),
        issue: form.issue,
        vendor: form.vendor,
        cost: Number(form.cost) || 0,
        notes: form.notes
      });
      setOpen(false);
      setForm({ asset_id: '', issue: '', vendor: '', cost: '', notes: '' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bakım kaydı oluşturulamadı.');
    }
  }

  async function handleComplete(rec: MaintenanceRecord) {
    const costStr = window.prompt(
      `${rec.asset_code} bakımını tamamlıyorsunuz.\nNihai servis maliyeti (₺):`,
      String(rec.cost || 0)
    );
    if (costStr === null) return;
    await api.completeMaintenance(rec.id, { cost: Number(costStr) || 0 });
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Bakım & Arıza Takibi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Servise gönderilen demirbaşların arıza kayıtları, servis firmaları ve maliyet takibi
          </p>
        </div>
        <button
          onClick={() => {
            setError('');
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Arıza / Bakım Kaydı Aç
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {records.map((rec) => {
          const isDone = rec.status === 'completed';
          return (
            <div
              key={rec.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {rec.asset_code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">{rec.asset_name}</h3>
                  </div>
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Tamamlandı
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      <Wrench className="w-3.5 h-3.5" />
                      Serviste
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-700 mt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {rec.issue}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 mt-3">
                  <div>
                    <span className="text-slate-400">Servis / Firma:</span>
                    <div className="font-semibold text-slate-800">{rec.vendor}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Maliyet:</span>
                    <div className="font-semibold text-slate-800">{formatTRY(rec.cost)}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Açılış Tarihi:</span>
                    <div className="font-medium">{rec.opened_date}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Tamamlanma:</span>
                    <div className="font-medium">{rec.completed_date || 'Devam ediyor'}</div>
                  </div>
                </div>

                {rec.notes && (
                  <p className="text-xs text-slate-500 mt-3 italic">Not: {rec.notes}</p>
                )}
              </div>

              {!isDone && (
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => handleComplete(rec)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Bakımı Tamamla & Kullanıma Al
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Bakım / Arıza Kaydı"
        subtitle="Seçilen demirbaş otomatik olarak 'Bakımda / Arızalı' durumuna geçer"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Demirbaş *</label>
            <select
              required
              value={form.asset_id}
              onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Demirbaş seçiniz...</option>
              {eligibleAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Arıza / Bakım Açıklaması *
            </label>
            <textarea
              required
              rows={2}
              value={form.issue}
              onChange={(e) => setForm({ ...form, issue: e.target.value })}
              placeholder="Örn: Batarya şişmesi nedeniyle yetkili servise gönderildi"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Servis / Firma *
              </label>
              <input
                required
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                placeholder="Örn: Apple Yetkili Servis"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tahmini Maliyet (₺)
              </label>
              <input
                type="number"
                min="0"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
                placeholder="0"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notlar</label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Servis takip no, tahmini teslim tarihi..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              Kaydı Oluştur
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
