import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  Printer,
  QrCode,
  ScanLine,
  XCircle
} from 'lucide-react';
import { api, getOrgLists } from '../api';
import type { AuditDetail, AuditSession, CompanySettings } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function AuditsPage({
  isAdmin,
  settings,
  onOpenAsset
}: {
  isAdmin: boolean;
  settings: CompanySettings | null;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const { branches } = getOrgLists(settings);
  const [sessions, setSessions] = useState<AuditSession[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AuditDetail | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [scanCode, setScanCode] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified' | 'missing'>('all');
  const [form, setForm] = useState({
    title: '',
    branch: branches[0] || 'İstanbul Merkez',
    notes: ''
  });

  const loadSessions = useCallback(async () => {
    const list = await api.getAudits();
    setSessions(list);
    setActiveId((prev) => prev ?? (list[0]?.id ?? null));
  }, []);

  const loadDetail = useCallback(async (id: number | null) => {
    if (!id) {
      setDetail(null);
      return;
    }
    const res = await api.getAuditDetail(id);
    setDetail(res);
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    loadDetail(activeId);
  }, [activeId, loadDetail]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.createAudit(form);
      setCreateOpen(false);
      setForm({ title: '', branch: branches[0] || 'İstanbul Merkez', notes: '' });
      await loadSessions();
      setActiveId(res.id);
      notify('success', 'Sayım dönemi başlatıldı', 'Şubedeki tüm aktif demirbaşlar listeye eklendi.');
    } catch (err) {
      notify('error', 'Başlatılamadı', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleCheck(assetId: number, status: 'verified' | 'missing' | 'pending') {
    if (!detail) return;
    try {
      await api.checkAuditItem(detail.id, { asset_id: assetId, status });
      await Promise.all([loadDetail(detail.id), loadSessions()]);
      if (status === 'verified') notify('success', 'Varlık doğrulandı');
      if (status === 'missing') notify('error', 'Kayıp olarak işaretlendi');
    } catch (err) {
      notify('error', 'İşlem başarısız', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleQuickScan(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !scanCode.trim()) return;
    try {
      await api.checkAuditItem(detail.id, {
        code: scanCode.trim(),
        status: 'verified',
        note: 'QR/Kod okutularak doğrulandı'
      });
      setScanCode('');
      await Promise.all([loadDetail(detail.id), loadSessions()]);
      notify('success', 'QR / Kod doğrulandı', `${scanCode.trim()} sayım listesinde onaylandı.`);
    } catch (err) {
      notify('error', 'Kod doğrulanamadı', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleComplete() {
    if (!detail) return;
    await api.completeAudit(detail.id);
    await Promise.all([loadDetail(detail.id), loadSessions()]);
    notify('success', 'Sayım dönemi kapatıldı', 'Dönem sonu sayım raporu kilitlendi.');
  }

  const total = detail?.items.length ?? 0;
  const verified = detail?.items.filter((i) => i.status === 'verified').length ?? 0;
  const missing = detail?.items.filter((i) => i.status === 'missing').length ?? 0;
  const pending = detail?.items.filter((i) => i.status === 'pending').length ?? 0;
  const progress = total > 0 ? Math.round(((verified + missing) / total) * 100) : 0;

  const visibleItems = (detail?.items || []).filter((i) =>
    filter === 'all' ? true : i.status === filter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
            Fiziksel Envanter Sayımı
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Şube bazlı dönemsel sayım başlatın, QR okutarak doğrulayın ve kayıp/eksik raporu alın
          </p>
        </div>
        <div className="flex items-center gap-2">
          {detail && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Sayım Raporu
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Yeni Sayım Başlat
            </button>
          )}
        </div>
      </div>

      {/* Session Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
        {sessions.map((s) => {
          const pct = s.total_items > 0 ? Math.round(((s.verified_count + s.missing_count) / s.total_items) * 100) : 0;
          const active = s.id === activeId;
          return (
            <button
              key={s.id}
              onClick={() => setActiveId(s.id)}
              className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#161C24] border-blue-500 ring-1 ring-blue-500/30'
                  : 'bg-white dark:bg-[#161C24]/60 border-zinc-200/90 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                  {s.branch}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    s.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-zinc-500/15 text-zinc-400'
                  }`}
                >
                  {s.status === 'active' ? 'Devam Ediyor' : 'Tamamlandı'}
                </span>
              </div>
              <div className="text-sm font-bold text-zinc-950 dark:text-white mt-1 truncate">
                {s.title}
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-[11px] tabular-nums text-zinc-500">
                  <span>%{pct} tamamlandı</span>
                  <span>
                    {s.verified_count} ✓ · {s.missing_count} ✕ · {s.pending_count} bekliyor
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Audit Workspace */}
      {detail && (
        <div className="printable-area space-y-4">
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-blue-500" />
                  <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                    {detail.title}
                  </h3>
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {detail.branch} · Başlatan: {detail.started_by} · {detail.started_at}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center tabular-nums">
                  <div className="text-lg font-extrabold text-blue-500">%{progress}</div>
                  <div className="text-[10px] text-zinc-400">İlerleme</div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center tabular-nums">
                  <div className="text-lg font-extrabold text-emerald-500">{verified}</div>
                  <div className="text-[10px] text-zinc-400">Doğrulandı</div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center tabular-nums">
                  <div className="text-lg font-extrabold text-rose-500">{missing}</div>
                  <div className="text-[10px] text-zinc-400">Kayıp</div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-zinc-500/10 border border-zinc-500/20 text-center tabular-nums">
                  <div className="text-lg font-extrabold text-zinc-400">{pending}</div>
                  <div className="text-[10px] text-zinc-400">Bekliyor</div>
                </div>
                {isAdmin && detail.status === 'active' && (
                  <button
                    onClick={handleComplete}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer no-print"
                  >
                    Sayımı Tamamla
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${total ? (verified / total) * 100 : 0}%` }}
              />
              <div
                className="h-full bg-rose-500 transition-all"
                style={{ width: `${total ? (missing / total) * 100 : 0}%` }}
              />
            </div>

            {/* Quick QR / Code Scanner Bar */}
            {detail.status === 'active' && (
              <form onSubmit={handleQuickScan} className="flex flex-col sm:flex-row gap-2 pt-1 no-print">
                <div className="relative flex-1">
                  <QrCode className="w-4 h-4 text-blue-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={scanCode}
                    onChange={(e) => setScanCode(e.target.value)}
                    placeholder="QR kod veya Demirbaş Kodu okutun / yazın (örn: DMB-2026-012) ve Enter'a basın..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] text-zinc-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  Anında Doğrula
                </button>
              </form>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 no-print">
            {(
              [
                ['all', `Tümü (${total})`],
                ['pending', `Bekleyen (${pending})`],
                ['verified', `Doğrulanan (${verified})`],
                ['missing', `Kayıp (${missing})`]
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  filter === k
                    ? 'bg-[#059669] text-white'
                    : 'bg-white dark:bg-[#161C24] text-zinc-500 border border-zinc-200 dark:border-zinc-800'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Checklist Table */}
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-50/90 dark:bg-[#0F1419]/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Demirbaş</th>
                    <th className="px-4 py-3">Konum / Zimmetli</th>
                    <th className="px-4 py-3">Sayım Durumu</th>
                    <th className="px-4 py-3">Kontrol Bilgisi</th>
                    {detail.status === 'active' && <th className="px-4 py-3 text-right no-print">İşaretle</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {visibleItems.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40">
                      <td className="px-4 py-3">
                        <button
                          onClick={() => onOpenAsset(item.asset_id)}
                          className="flex items-center gap-3 text-left group cursor-pointer"
                        >
                          {item.asset_image && !item.asset_image.endsWith('.svg') ? (
                            <img
                              src={item.asset_image}
                              alt={item.asset_name}
                              className="w-9 h-9 rounded-lg object-cover border border-zinc-200 dark:border-white/10 shrink-0 bg-[#0B0C10]"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                              <QrCode className="w-4 h-4" />
                            </div>
                          )}
                          <div>
                            <div className="font-mono font-bold text-blue-500 group-hover:underline">
                              {item.asset_code}
                            </div>
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.asset_name}
                            </div>
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-zinc-800 dark:text-zinc-200">{item.asset_location}</div>
                        <div className="text-[11px] text-zinc-400">
                          {item.assigned_employee_name || 'Depoda'}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {item.status === 'verified' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" /> Doğrulandı
                          </span>
                        ) : item.status === 'missing' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30">
                            <AlertTriangle className="w-3 h-3" /> Kayıp / Bulunamadı
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-500/15 text-zinc-400 border border-zinc-500/25">
                            <Clock className="w-3 h-3" /> Bekliyor
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-zinc-400">
                        {item.checked_at ? `${item.checked_by} · ${item.checked_at}` : 'Henüz sayılmadı'}
                      </td>
                      {detail.status === 'active' && (
                        <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleCheck(item.asset_id, 'verified')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Doğrula
                            </button>
                            <button
                              onClick={() => handleCheck(item.asset_id, 'missing')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Kayıp
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* New Audit Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Yeni Fiziksel Sayım Dönemi"
        subtitle="Seçilen şubedeki tüm aktif demirbaşlar otomatik olarak sayım listesine alınır"
        size="sm"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Sayım Başlığı *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Örn: 2027 Q1 Ankara Şube Sayımı"
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Kapsam (Şube)
            </label>
            <select
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            >
              <option value="all">Tüm Şubeler</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Notlar
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
            >
              Sayımı Başlat
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
