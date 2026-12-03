import { useState } from 'react';
import { Globe, Mail, MapPin, Package, Phone, Plus, Trash2, User } from 'lucide-react';
import { api, formatTRY } from '../api';
import type { Supplier } from '../types';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function SuppliersPage({
  suppliers,
  isAdmin,
  onRefresh
}: {
  suppliers: Supplier[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [form, setForm] = useState({
    name: '',
    category: 'IT & Donanım',
    contact_name: '',
    email: '',
    phone: '',
    tax_no: '',
    city: 'İstanbul',
    website: '',
    notes: ''
  });

  const totalSpend = suppliers.reduce((s, v) => s + v.total_spend, 0);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createSupplier(form);
      setOpen(false);
      setForm({
        name: '',
        category: 'IT & Donanım',
        contact_name: '',
        email: '',
        phone: '',
        tax_no: '',
        city: 'İstanbul',
        website: '',
        notes: ''
      });
      notify('success', 'Tedarikçi eklendi', form.name);
      await onRefresh();
    } catch (err) {
      notify('error', 'Eklenemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.deleteSupplier(deleteTarget.id);
    notify('success', 'Tedarikçi silindi', deleteTarget.name);
    setDeleteTarget(null);
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
            Tedarikçi Rehberi & Alım Hacmi
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Kurumsal tedarikçiler, yetkili iletişim bilgileri ve demirbaş alım toplamları ({suppliers.length} firma · {formatTRY(totalSpend)})
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-500 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Tedarikçi
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {suppliers.map((v) => (
          <div
            key={v.id}
            className="bg-white dark:bg-[#0D0E12] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                    {v.category}
                  </span>
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">
                    {v.name}
                  </h3>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setDeleteTarget(v)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-3.5 space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                {v.contact_name && (
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>{v.contact_name}</span>
                  </div>
                )}
                {v.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{v.email}</span>
                  </div>
                )}
                {v.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="tabular-nums">{v.phone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400" /> {v.city}
                  </span>
                  {v.website && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                      <Globe className="w-3 h-3" /> {v.website}
                    </span>
                  )}
                </div>
              </div>

              {v.notes && (
                <p className="text-[11px] text-zinc-400 mt-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.05]">
                  {v.notes}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-500 font-semibold">
                <Package className="w-3.5 h-3.5" />
                {v.asset_count} Demirbaş · {v.stock_count} Sarf
              </span>
              <span className="font-extrabold text-zinc-950 dark:text-white tabular-nums">
                {formatTRY(v.total_spend)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Tedarikçi Firma"
        subtitle="Fatura, servis ve satın alma süreçlerinde takip edilecek tedarikçi kartı"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Firma Ünvanı *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kategori
              </label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yetkili Kişi
              </label>
              <input
                value={form.contact_name}
                onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                E-posta
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Telefon
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Vergi No
              </label>
              <input
                value={form.tax_no}
                onChange={(e) => setForm({ ...form, tax_no: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şehir
              </label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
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
              Tedarikçiyi Kaydet
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Tedarikçi Kaydını Sil"
        message={`${deleteTarget?.name} firmasını rehberden silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        danger
      />
    </div>
  );
}
