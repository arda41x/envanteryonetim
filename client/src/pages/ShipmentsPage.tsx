import { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  Trash2,
  Truck,
  User
} from 'lucide-react';
import type { Asset, CompanySettings, Shipment } from '../types';
import { api, getOrgLists } from '../api';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

const CARRIERS = [
  'Yurtiçi Kargo',
  'Aras Kargo',
  'MNG Kargo',
  'Sürat Kargo',
  'UPS / DHL',
  'Şirket İçi Kurye / Filo'
];

export function ShipmentsPage({
  shipments,
  assets,
  isAdmin,
  settings,
  onRefresh,
  onOpenAsset
}: {
  shipments: Shipment[];
  assets: Asset[];
  isAdmin: boolean;
  settings: CompanySettings | null;
  onRefresh: () => Promise<void>;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const { branches } = getOrgLists(settings);
  const [filter, setFilter] = useState<'all' | 'in_transit' | 'delivered'>('all');
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    asset_id: '',
    carrier: CARRIERS[0],
    tracking_no: '',
    recipient_name: '',
    destination_branch: branches[0] || 'İstanbul Merkez',
    destination_address: '',
    notes: ''
  });

  const filtered = shipments.filter((s) => (filter === 'all' ? true : s.status === filter));
  const inTransitCount = shipments.filter((s) => s.status !== 'delivered').length;
  const deliveredCount = shipments.filter((s) => s.status === 'delivered').length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createShipment({
        ...form,
        asset_id: Number(form.asset_id)
      });
      setOpen(false);
      setForm({
        asset_id: '',
        carrier: CARRIERS[0],
        tracking_no: '',
        recipient_name: '',
        destination_branch: branches[0] || 'İstanbul Merkez',
        destination_address: '',
        notes: ''
      });
      notify('success', 'Kargo / Dağıtım kaydı açıldı', `${form.carrier} · ${form.recipient_name}`);
      await onRefresh();
    } catch (err) {
      notify('error', 'Kayıt açılamadı', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeliver(s: Shipment) {
    try {
      await api.deliverShipment(s.id);
      notify(
        'success',
        'Teslim alındı',
        `${s.asset_code} teslim edildi ve şubesi "${s.destination_branch}" olarak güncellendi.`
      );
      await onRefresh();
    } catch (err) {
      notify('error', 'Güncellenemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.deleteShipment(deleteTarget.id);
    notify('success', 'Kargo kaydı silindi');
    setDeleteTarget(null);
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
            Dağıtım & Kargo Takibi
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Şubelere veya uzaktan çalışan personele gönderilen demirbaşların kargo ve teslimat süreci
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] transition cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Kargo / Sevkiyat
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#11131A] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
          <div className="text-xs text-zinc-500">Yolda / Dağıtımda</div>
          <div className="text-2xl font-bold text-blue-500 mt-1 tabular-nums">{inTransitCount}</div>
        </div>
        <div className="bg-white dark:bg-[#11131A] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
          <div className="text-xs text-zinc-500">Teslim Edildi</div>
          <div className="text-2xl font-bold text-emerald-500 mt-1 tabular-nums">
            {deliveredCount}
          </div>
        </div>
        <div className="bg-white dark:bg-[#11131A] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
          <div className="text-xs text-zinc-500">Toplam Sevkiyat</div>
          <div className="text-2xl font-bold text-zinc-950 dark:text-white mt-1 tabular-nums">
            {shipments.length}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-[#11131A] p-1 rounded-xl w-fit border border-zinc-200/80 dark:border-white/[0.08]">
        {(
          [
            ['all', 'Tümü'],
            ['in_transit', 'Yolda'],
            ['delivered', 'Teslim Edildi']
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filter === k
                ? 'bg-white dark:bg-white/10 text-zinc-950 dark:text-white shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#11131A] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] py-14 text-center space-y-2">
          <Truck className="w-8 h-8 text-zinc-400 mx-auto" />
          <div className="text-sm font-semibold text-zinc-900 dark:text-white">
            Kargo / dağıtım kaydı bulunmuyor
          </div>
          <p className="text-xs text-zinc-500">
            Şubelere veya uzaktan çalışan personele gönderilen cihazları takip numarasıyla kaydedin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="bg-white dark:bg-[#11131A] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => onOpenAsset(s.asset_id)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="font-mono text-xs font-bold text-blue-500 group-hover:underline">
                      {s.asset_code}
                    </div>
                    <div className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">
                      {s.asset_name}
                    </div>
                  </button>
                  {s.status === 'delivered' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Teslim Edildi
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/25 shrink-0">
                      <Truck className="w-3 h-3" /> Dağıtımda / Yolda
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {s.carrier}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-right text-zinc-400 truncate">
                    {s.tracking_no || 'Takip No Yok'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{s.recipient_name}</span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{s.destination_branch}</span>
                  </div>
                </div>

                {s.destination_address && (
                  <div className="text-[11px] text-zinc-400 bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06] rounded-xl px-3 py-2">
                    {s.destination_address}
                    {s.notes ? ` · ${s.notes}` : ''}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-between gap-2 text-[11px]">
                <span className="text-zinc-400 tabular-nums">
                  Çıkış: {s.shipped_at}
                  {s.delivered_at ? ` · Teslim: ${s.delivered_at}` : ''}
                </span>
                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    {s.status !== 'delivered' && (
                      <button
                        onClick={() => handleDeliver(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Teslim Alındı
                      </button>
                    )}
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Kaydı Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Kargo / Dağıtım Sevkiyatı"
        subtitle="Teslim onaylandığında demirbaşın şube konumu otomatik güncellenir"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Gönderilecek Demirbaş *
              </label>
              <select
                required
                value={form.asset_id}
                onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                <option value="">Demirbaş seçiniz...</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name} ({a.branch})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kargo / Taşıyıcı *
              </label>
              <select
                value={form.carrier}
                onChange={(e) => setForm({ ...form, carrier: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                {CARRIERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Takip Numarası
              </label>
              <input
                value={form.tracking_no}
                onChange={(e) => setForm({ ...form, tracking_no: e.target.value })}
                placeholder="Örn: YK-94827163"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Alıcı Adı Soyadı *
              </label>
              <input
                required
                value={form.recipient_name}
                onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
                placeholder="Örn: Burak Aydın"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Hedef Şube *
              </label>
              <select
                value={form.destination_branch}
                onChange={(e) => setForm({ ...form, destination_branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Teslimat Adresi
              </label>
              <input
                value={form.destination_address}
                onChange={(e) => setForm({ ...form, destination_address: e.target.value })}
                placeholder="Açık adres veya ofis kat/oda bilgisi"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Sevkiyat Notu
              </label>
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Kutu içeriği, şarj cihazı vb."
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              disabled={saving}
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
            >
              {saving ? 'Kaydediliyor...' : 'Kargoyu Kaydet'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Sevkiyat Kaydını Sil"
        message={`${deleteTarget?.asset_code} sevkiyat kaydını silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        danger
      />
    </div>
  );
}
