import { useState } from 'react';
import { CheckCircle2, Clock, Plus, XCircle } from 'lucide-react';
import { api, getOrgLists } from '../api';
import type { Asset, AssetRequest, AuthUser, CompanySettings } from '../types';
import { PriorityBadge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

const TYPE_LABELS: Record<AssetRequest['type'], string> = {
  asset: 'Demirbaş Talebi',
  consumable: 'Sarf Malzeme',
  license: 'Yazılım Lisansı',
  maintenance: 'Bakım / Destek'
};

export function RequestsPage({
  requests,
  assets,
  user,
  isAdmin,
  settings,
  onRefresh,
  onOpenAsset
}: {
  requests: AssetRequest[];
  assets: Asset[];
  user: AuthUser | null;
  isAdmin: boolean;
  settings: CompanySettings | null;
  onRefresh: () => Promise<void>;
  onOpenAsset?: (id: number) => void;
}) {
  const { notify } = useToast();
  const { departments } = getOrgLists(settings);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [open, setOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<{
    req: AssetRequest;
    status: 'approved' | 'rejected';
  } | null>(null);
  const [managerNote, setManagerNote] = useState('');

  const [form, setForm] = useState({
    department: departments[0] || 'Bilgi Teknolojileri',
    type: 'asset' as AssetRequest['type'],
    title: '',
    quantity: '1',
    urgency: 'normal' as 'low' | 'normal' | 'high',
    asset_id: '',
    reason: ''
  });

  const filtered = requests.filter((r) => (filter === 'all' ? true : r.status === filter));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createRequest({
        requester_name: user?.full_name || 'Personel',
        department: form.department,
        type: form.type,
        title: form.title,
        quantity: Number(form.quantity) || 1,
        urgency: form.urgency,
        asset_id: form.type === 'maintenance' && form.asset_id ? Number(form.asset_id) : null,
        reason: form.reason
      });
      setOpen(false);
      setForm({
        department: departments[0] || 'Bilgi Teknolojileri',
        type: 'asset',
        title: '',
        quantity: '1',
        urgency: 'normal',
        asset_id: '',
        reason: ''
      });
      notify('success', 'Talep oluşturuldu', 'Yönetici onayına iletildi.');
      await onRefresh();
    } catch (err) {
      notify('error', 'Talep açılamadı', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleDecision(e: React.FormEvent) {
    e.preventDefault();
    if (!decisionTarget) return;
    try {
      await api.decideRequest(decisionTarget.req.id, {
        status: decisionTarget.status,
        manager_note: managerNote
      });
      notify(
        'success',
        decisionTarget.status === 'approved' ? 'Talep onaylandı' : 'Talep reddedildi',
        decisionTarget.req.title
      );
      setDecisionTarget(null);
      setManagerNote('');
      await onRefresh();
    } catch (err) {
      notify('error', 'İşlem başarısız', err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
            Personel Talep & Onay Yönetimi
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Çalışanların yeni donanım, sarf malzeme ve lisans talepleri ile yönetici onay akışı
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-500 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Yeni Talep Aç
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        {(
          [
            ['all', 'Tümü'],
            ['pending', 'Onay Bekleyen'],
            ['approved', 'Onaylanan'],
            ['rejected', 'Reddedilen']
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filter === k
                ? 'bg-zinc-950 dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-zinc-900 text-zinc-500 border border-zinc-200 dark:border-zinc-800'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((req) => (
          <div
            key={req.id}
            className="bg-white dark:bg-[#0D0E12] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[11px] font-bold text-blue-500">
                    TLP-{String(req.id).padStart(3, '0')}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                    {TYPE_LABELS[req.type]}
                  </span>
                  <PriorityBadge priority={req.urgency} />
                </div>
                {req.status === 'pending' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 shrink-0">
                    <Clock className="w-3 h-3" /> Bekliyor
                  </span>
                ) : req.status === 'approved' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 shrink-0">
                    <CheckCircle2 className="w-3 h-3" /> Onaylandı
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-500 shrink-0">
                    <XCircle className="w-3 h-3" /> Reddedildi
                  </span>
                )}
              </div>

              <h3 className="text-sm font-bold text-zinc-950 dark:text-white mt-2">
                {req.title}{' '}
                <span className="text-xs font-medium text-zinc-400">({req.quantity} adet)</span>
              </h3>
              <div className="text-xs text-zinc-500 mt-1">
                {req.requester_name} · {req.department} · {req.created_at}
              </div>

              {req.asset_id && req.asset_code && (
                <button
                  type="button"
                  onClick={() => onOpenAsset?.(req.asset_id!)}
                  className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 cursor-pointer"
                >
                  İlgili Demirbaş: {req.asset_code} — {req.asset_name}
                </button>
              )}

              {req.reason && (
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-3 p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06]">
                  {req.reason}
                </p>
              )}

              {req.manager_note && (
                <div className="text-[11px] text-zinc-400 mt-2.5">
                  <strong className="text-zinc-200">{req.decided_by} Kararı:</strong>{' '}
                  {req.manager_note}
                </div>
              )}
            </div>

            {isAdmin && req.status === 'pending' && (
              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.07] flex justify-end gap-2">
                <button
                  onClick={() => {
                    setManagerNote('');
                    setDecisionTarget({ req, status: 'rejected' });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reddet
                </button>
                <button
                  onClick={() => {
                    setManagerNote('');
                    setDecisionTarget({ req, status: 'approved' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Onayla
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* New Request Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Demirbaş / Sarf Talebi"
        subtitle="İhtiyacınızı belirtin, BT / İdari İşler onayına otomatik iletilsin"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Talep Başlığı *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder='Örn: 27" İkinci Monitör veya HP 59A Toner'
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Talep Türü
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as AssetRequest['type'] })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option value="asset">Demirbaş Talebi</option>
                <option value="consumable">Sarf Malzeme</option>
                <option value="license">Yazılım Lisansı</option>
                <option value="maintenance">Bakım / Destek</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Departman *
              </label>
              <input
                required
                list="req-departments-list"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <datalist id="req-departments-list">
                {departments.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Miktar
              </label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Aciliyet
              </label>
              <select
                value={form.urgency}
                onChange={(e) =>
                  setForm({ ...form, urgency: e.target.value as 'low' | 'normal' | 'high' })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option value="low">Düşük</option>
                <option value="normal">Normal</option>
                <option value="high">Yüksek Öncelik</option>
              </select>
            </div>
          </div>
          {form.type === 'maintenance' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Arızalı / İlgili Demirbaş (Onaylandığında otomatik servise alınır)
              </label>
              <select
                value={form.asset_id}
                onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option value="">Demirbaş seçin (opsiyonel)...</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name} ({a.branch})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Gerekçe / Açıklama
            </label>
            <textarea
              rows={2}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
            >
              Talebi Gönder
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Decision Modal */}
      <Modal
        open={!!decisionTarget}
        onClose={() => setDecisionTarget(null)}
        title={decisionTarget?.status === 'approved' ? 'Talebi Onayla' : 'Talebi Reddet'}
        subtitle={decisionTarget?.req.title}
        size="sm"
      >
        <form onSubmit={handleDecision} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Yönetici Notu
            </label>
            <textarea
              rows={2}
              value={managerNote}
              onChange={(e) => setManagerNote(e.target.value)}
              placeholder="Onay veya red gerekçesi..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDecisionTarget(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer ${
                decisionTarget?.status === 'approved'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              Kararı Kaydet
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
