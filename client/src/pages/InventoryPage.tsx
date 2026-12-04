import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  History,
  Pencil,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import type { CompanySettings, InventoryItem, StockMovement, Supplier } from '../types';
import { api, formatTRY, getOrgLists } from '../api';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function InventoryPage({
  items,
  selectedBranch,
  isAdmin,
  settings,
  suppliers,
  onRefresh
}: {
  items: InventoryItem[];
  selectedBranch: string;
  isAdmin: boolean;
  settings: CompanySettings | null;
  suppliers: Supplier[];
  onRefresh: () => Promise<void>;
}) {
  const { notify } = useToast();
  const { branches, departments, invCategories } = getOrgLists(settings);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<{
    item: InventoryItem;
    type: 'in' | 'out';
  } | null>(null);
  const [historyItem, setHistoryItem] = useState<InventoryItem | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [amount, setAmount] = useState('1');
  const [department, setDepartment] = useState(departments[0] || 'Bilgi Teknolojileri');
  const [reason, setReason] = useState('');

  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: invCategories[0] || 'IT Aksesuar',
    quantity: '10',
    min_quantity: '5',
    unit: 'Adet',
    unit_price: '',
    supplier: '',
    branch: branches[0] || 'İstanbul Merkez',
    location: 'Ana Depo - Raf A1'
  });

  const filtered = items.filter((i) =>
    selectedBranch === 'all' ? true : i.branch === selectedBranch
  );

  function openCreate() {
    setEditing(null);
    setForm({
      sku: '',
      name: '',
      category: invCategories[0] || 'IT Aksesuar',
      quantity: '10',
      min_quantity: '5',
      unit: 'Adet',
      unit_price: '',
      supplier: '',
      branch: selectedBranch !== 'all' ? selectedBranch : branches[0] || 'İstanbul Merkez',
      location: 'Ana Depo - Raf A1'
    });
    setFormOpen(true);
  }

  function openEdit(item: InventoryItem) {
    setEditing(item);
    setForm({
      sku: item.sku,
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      min_quantity: String(item.min_quantity),
      unit: item.unit,
      unit_price: String(item.unit_price),
      supplier: item.supplier || '',
      branch: item.branch,
      location: item.location
    });
    setFormOpen(true);
  }

  async function openHistory(item: InventoryItem) {
    setHistoryItem(item);
    const list = await api.getStockMovements(item.id);
    setMovements(list);
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editing) {
        const updated = await api.updateInventoryItem(editing.id, {
          ...form,
          quantity: Number(form.quantity) || 0,
          min_quantity: Number(form.min_quantity) || 5,
          unit_price: Number(form.unit_price) || 0
        });
        notify('success', 'Stok kartı güncellendi', `${updated.sku} — ${updated.name}`);
      } else {
        const created = await api.createInventoryItem({
          ...form,
          quantity: Number(form.quantity) || 0,
          min_quantity: Number(form.min_quantity) || 5,
          unit_price: Number(form.unit_price) || 0
        });
        notify('success', 'Stok kartı açıldı', `${created.sku} — ${created.name}`);
      }
      setFormOpen(false);
      setEditing(null);
      await onRefresh();
    } catch (err) {
      notify('error', 'Hata', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteInventoryItem(deleteTarget.id);
      notify('success', 'Stok kartı silindi', deleteTarget.name);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify('error', 'Silinemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;
    try {
      await api.adjustInventory(adjustTarget.item.id, {
        type: adjustTarget.type,
        amount: Number(amount),
        department,
        reason
      });
      notify(
        'success',
        adjustTarget.type === 'in' ? 'Stok girişi yapıldı' : 'Stok çıkışı yapıldı',
        `${adjustTarget.item.name} (${amount} ${adjustTarget.item.unit})`
      );
      setAdjustTarget(null);
      setAmount('1');
      setReason('');
      await onRefresh();
    } catch (err) {
      notify('error', 'Stok güncellenemedi', err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Sarf Malzeme & Stok Kontrolü
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Depo stok seviyeleri, kritik uyarı eşikleri ve hareket tarihçesi ({filtered.length} kalem)
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Stok Kartı
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 py-14 text-center space-y-3">
          <Boxes className="w-8 h-8 text-zinc-400 mx-auto" />
          <div>
            <div className="text-sm font-bold text-zinc-900 dark:text-white">
              Henüz sarf malzeme stoğu tanımlanmadı
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Toner, kablo, kırtasiye veya yedek parça stok kartlarınızı buradan takip edebilirsiniz.
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> İlk Stok Kartını Aç
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50/90 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Malzeme</th>
                  <th className="px-4 py-3">Şube / Raf</th>
                  <th className="px-4 py-3">Mevcut Stok</th>
                  <th className="px-4 py-3 text-right">Birim / Toplam</th>
                  <th className="px-4 py-3 text-right">Stok Hareketi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {filtered.map((item) => {
                  const isLow = item.quantity <= item.min_quantity;
                  return (
                    <tr
                      key={item.id}
                      className={`transition ${
                        isLow
                          ? 'bg-rose-50/40 dark:bg-rose-950/15 hover:bg-rose-50/70 dark:hover:bg-rose-950/25'
                          : 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-zinc-950 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
                          {item.name}
                          {isLow && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                              <AlertTriangle className="w-3 h-3" />
                              Kritik
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {item.category} · {item.supplier || 'Genel Tedarik'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          {item.branch}
                        </div>
                        <div className="text-[11px] text-zinc-400">{item.location}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <span
                          className={`text-sm font-extrabold ${
                            isLow ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-950 dark:text-zinc-50'
                          }`}
                        >
                          {item.quantity} {item.unit}
                        </span>
                        <span className="text-[11px] text-zinc-400 ml-1.5">
                          / Min {item.min_quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          {formatTRY(item.quantity * item.unit_price)}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          Birim: {formatTRY(item.unit_price)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => {
                                  setAmount('1');
                                  setReason('');
                                  setAdjustTarget({ item, type: 'in' });
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950 transition cursor-pointer"
                              >
                                <ArrowUpCircle className="w-3.5 h-3.5" />
                                Giriş
                              </button>
                              <button
                                onClick={() => {
                                  setAmount('1');
                                  setReason('');
                                  setAdjustTarget({ item, type: 'out' });
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950 transition cursor-pointer"
                              >
                                <ArrowDownCircle className="w-3.5 h-3.5" />
                                Çıkış
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => openHistory(item)}
                            title="Hareket Geçmişi"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => openEdit(item)}
                                title="Stok Kartını Düzenle"
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-blue-500 hover:bg-blue-500/10 transition cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(item)}
                                title="Stok Kartını Sil"
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      <Modal
        open={!!adjustTarget}
        onClose={() => setAdjustTarget(null)}
        title={adjustTarget?.type === 'in' ? 'Depo Stok Girişi (+)' : 'Depo Stok Çıkışı (-)'}
        subtitle={
          adjustTarget
            ? `${adjustTarget.item.sku} — ${adjustTarget.item.name} (Mevcut: ${adjustTarget.item.quantity} ${adjustTarget.item.unit})`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Miktar ({adjustTarget?.item.unit}) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Departman
              </label>
              <input
                list="inv-departments-list"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <datalist id="inv-departments-list">
                {departments.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Açıklama / Fatura No
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                adjustTarget?.type === 'in'
                  ? 'Tedarik irsaliyesi / fatura no'
                  : 'Teslim edilen ekip veya kullanım amacı'
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer ${
                adjustTarget?.type === 'in'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {adjustTarget?.type === 'in' ? 'Stoğa Ekle' : 'Stoktan Düş'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create / Edit Inventory Card Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Stok Kartını Düzenle' : 'Yeni Sarf Malzeme Kartı'}
        subtitle={
          editing
            ? `${editing.sku} stok kalemi bilgilerini güncelleyin`
            : 'Depo ve kritik eşik takibi için yeni sarf kalemi tanımlayın'
        }
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Malzeme Adı *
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
                SKU (Opsiyonel)
              </label>
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="Otomatik SRF-XXX"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kategori
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                {Array.from(new Set([...invCategories, form.category].filter(Boolean))).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {!editing && (
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Başlangıç Stoğu
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kritik Uyarı Eşiği
              </label>
              <input
                type="number"
                min="0"
                value={form.min_quantity}
                onChange={(e) => setForm({ ...form, min_quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Birim
              </label>
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Birim Fiyat (₺)
              </label>
              <input
                type="number"
                min="0"
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Tedarikçi
              </label>
              <input
                list="inv-suppliers-list"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                placeholder="Firma adı"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <datalist id="inv-suppliers-list">
                {suppliers.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şube
              </label>
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                {Array.from(new Set([...branches, form.branch].filter(Boolean))).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className={editing ? 'col-span-2' : ''}>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Raf Konumu *
              </label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 cursor-pointer"
            >
              {editing ? 'Değişiklikleri Kaydet' : 'Stok Kartını Aç'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Stok Kartını Sil"
        message={`${deleteTarget?.sku} — ${deleteTarget?.name} stok kartını ve hareket geçmişini silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        danger
      />

      {/* Stock Movement History Slide-Over */}
      {historyItem && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-zinc-950/50"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHistoryItem(null);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 h-full flex flex-col">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                  {historyItem.sku}
                </div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {historyItem.name}
                </h3>
              </div>
              <button
                onClick={() => setHistoryItem(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              {movements.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-8">
                  Henüz stok hareketi kaydedilmedi.
                </p>
              ) : (
                movements.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-bold ${
                          m.type === 'in'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {m.type === 'in' ? `+${m.amount}` : `-${m.amount}`} {historyItem.unit}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                        {m.previous_qty} → {m.new_qty}
                      </span>
                    </div>
                    {m.reason && (
                      <div className="text-zinc-700 dark:text-zinc-300 mt-1">{m.reason}</div>
                    )}
                    <div className="text-[11px] text-zinc-400 mt-1">
                      {m.department || 'Depo'} · {m.actor} · {m.created_at}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
