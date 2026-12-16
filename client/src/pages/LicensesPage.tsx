import { useState } from 'react';
import { Calendar, KeyRound, Minus, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { api, formatTRY } from '../api';
import { formatMoneyInput, parseMoneyInput } from '../utils/formatInputs';
import type { SoftwareLicense } from '../types';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function LicensesPage({
  licenses,
  isAdmin,
  onRefresh
}: {
  licenses: SoftwareLicense[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SoftwareLicense | null>(null);
  const [form, setForm] = useState({
    name: '',
    vendor: '',
    category: 'Verimlilik',
    seats_total: '10',
    seats_used: '1',
    annual_cost: '',
    billing_cycle: 'Yıllık',
    renewal_date: '',
    license_key: '',
    owner_department: 'Bilgi Teknolojileri',
    notes: ''
  });

  const totalAnnual = licenses.reduce((s, l) => s + (Number(l.annual_cost) || 0), 0);
  const totalSeats = licenses.reduce((s, l) => s + l.seats_total, 0);
  const usedSeats = licenses.reduce((s, l) => s + l.seats_used, 0);
  const expiringSoon = licenses.filter((l) => l.daysLeft !== null && l.daysLeft <= 60).length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createLicense({
        ...form,
        seats_total: Number(form.seats_total) || 1,
        seats_used: Number(form.seats_used) || 0,
        annual_cost: parseMoneyInput(form.annual_cost)
      });
      setOpen(false);
      setForm({
        name: '',
        vendor: '',
        category: 'Verimlilik',
        seats_total: '10',
        seats_used: '1',
        annual_cost: '',
        billing_cycle: 'Yıllık',
        renewal_date: '',
        license_key: '',
        owner_department: 'Bilgi Teknolojileri',
        notes: ''
      });
      notify('success', 'Lisans eklendi', form.name);
      await onRefresh();
    } catch (err) {
      notify('error', 'Eklenemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function adjustSeat(lic: SoftwareLicense, delta: number) {
    const next = Math.min(lic.seats_total, Math.max(0, lic.seats_used + delta));
    if (next === lic.seats_used) return;
    await api.updateLicense(lic.id, { seats_used: next });
    await onRefresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.deleteLicense(deleteTarget.id);
    notify('success', 'Lisans silindi', deleteTarget.name);
    setDeleteTarget(null);
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
            Yazılım Lisans & Abonelik Takibi
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            SaaS koltuk kullanımı, yıllık lisans maliyetleri ve yenileme uyarıları
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Lisans Ekle
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
          <div className="text-xs text-zinc-500">Yıllık Toplam Yazılım Maliyeti</div>
          <div className="text-2xl font-extrabold text-zinc-950 dark:text-white mt-1 tabular-nums">
            {formatTRY(totalAnnual)}
          </div>
        </div>
        <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
          <div className="text-xs text-zinc-500">Toplam Koltuk Kullanımı</div>
          <div className="text-2xl font-extrabold text-blue-500 mt-1 tabular-nums">
            {usedSeats} / {totalSeats}
            <span className="text-xs font-medium text-zinc-400 ml-2">
              (%{totalSeats ? Math.round((usedSeats / totalSeats) * 100) : 0})
            </span>
          </div>
        </div>
        <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
          <div className="text-xs text-zinc-500">Yenilemesi Yaklaşan (60 Gün)</div>
          <div className="text-2xl font-extrabold text-amber-500 mt-1 tabular-nums">
            {expiringSoon} Lisans
          </div>
        </div>
      </div>

      {/* License Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {licenses.map((lic) => {
          const pct = Math.min(100, Math.round((lic.seats_used / Math.max(1, lic.seats_total)) * 100));
          const isSoon = lic.daysLeft !== null && lic.daysLeft <= 60;
          return (
            <div
              key={lic.id}
              className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                      {lic.category} · {lic.vendor}
                    </span>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">
                      {lic.name}
                    </h3>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => setDeleteTarget(lic)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Seat utilization */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-zinc-500">Koltuk Doluluğu</span>
                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <button
                          onClick={() => adjustSeat(lic, -1)}
                          className="p-1 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      )}
                      <span className="font-bold text-zinc-950 dark:text-white">
                        {lic.seats_used} / {lic.seats_total}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => adjustSeat(lic, 1)}
                          className="p-1 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 95 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-zinc-500">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> Yenileme
                    </span>
                    <span
                      className={`font-semibold tabular-nums inline-flex items-center gap-1 ${
                        isSoon ? 'text-amber-500' : 'text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {isSoon && <ShieldAlert className="w-3.5 h-3.5" />}
                      {lic.renewal_date}
                      {lic.daysLeft !== null && ` (${lic.daysLeft}g)`}
                    </span>
                  </div>
                  {lic.license_key && (
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5" /> Anahtar
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400">{lic.license_key}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-zinc-400">{lic.owner_department}</span>
                <span className="font-extrabold text-zinc-950 dark:text-white tabular-nums">
                  {formatTRY(lic.annual_cost)}
                  <span className="text-[10px] font-normal text-zinc-400">/{lic.billing_cycle}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add License Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Yazılım Lisansı / Abonelik"
        subtitle="Yenileme tarihine 60 gün kala otomatik olarak Bildirim Merkezine düşer"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yazılım / Abonelik Adı *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Örn: GitHub Enterprise Cloud"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Sağlayıcı *
              </label>
              <input
                required
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                placeholder="Microsoft, Adobe..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kategori
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                <option>Verimlilik</option>
                <option>Tasarım</option>
                <option>Geliştirme</option>
                <option>Güvenlik</option>
                <option>Bulut & ERP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Toplam Koltuk
              </label>
              <input
                type="number"
                min="1"
                value={form.seats_total}
                onChange={(e) => setForm({ ...form, seats_total: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kullanılan Koltuk
              </label>
              <input
                type="number"
                min="0"
                value={form.seats_used}
                onChange={(e) => setForm({ ...form, seats_used: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yıllık Maliyet (₺)
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Örn: 24.000"
                value={form.annual_cost}
                onChange={(e) => setForm({ ...form, annual_cost: formatMoneyInput(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yenileme Tarihi *
              </label>
              <input
                type="date"
                required
                value={form.renewal_date}
                onChange={(e) => setForm({ ...form, renewal_date: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Lisans Anahtarı / Kod
              </label>
              <input
                value={form.license_key}
                onChange={(e) => setForm({ ...form, license_key: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Sorumlu Departman
              </label>
              <input
                value={form.owner_department}
                onChange={(e) => setForm({ ...form, owner_department: e.target.value })}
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
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
            >
              Lisansı Kaydet
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Yazılım Lisansını Sil"
        message={`${deleteTarget?.name} lisans kaydını kalıcı olarak silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        danger
      />
    </div>
  );
}
