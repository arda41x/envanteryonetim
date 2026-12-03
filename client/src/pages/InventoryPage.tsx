import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  History,
  Plus,
  X
} from 'lucide-react';
import type { InventoryItem, StockMovement } from '../types';
import { api, formatTRY } from '../api';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

const INV_CATEGORIES = [
  'Kırtasiye',
  'Yazıcı & Toner',
  'IT Aksesuar',
  'Kablo & Bağlantı',
  'Temizlik & Ofis'
];

export function InventoryPage({
  items,
  selectedBranch,
  onRefresh
}: {
  items: InventoryItem[];
  selectedBranch: string;
  onRefresh: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<{
    item: InventoryItem;
    type: 'in' | 'out';
  } | null>(null);
  const [historyItem, setHistoryItem] = useState<InventoryItem | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [amount, setAmount] = useState('1');
  const [department, setDepartment] = useState('Bilgi Teknolojileri');
  const [reason, setReason] = useState('');

  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: 'IT Aksesuar',
    quantity: '10',
    min_quantity: '5',
    unit: 'Adet',
    unit_price: '',
    supplier: '',
    branch: 'İstanbul Merkez',
    location: 'IT Dolabı - Raf B1'
  });

  const filtered = items.filter((i) =>
    selectedBranch === 'all' ? true : i.branch === selectedBranch
  );

  async function openHistory(item: InventoryItem) {
    setHistoryItem(item);
    const list = await api.getStockMovements(item.id);
    setMovements(list);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await api.createInventoryItem({
        ...form,
        quantity: Number(form.quantity) || 0,
        min_quantity: Number(form.min_quantity) || 5,
        unit_price: Number(form.unit_price) || 0
      });
      setAddOpen(false);
      notify('success', 'Stok kartı açıldı', `${created.sku} — ${created.name}`);
      await onRefresh();
    } catch (err) {
      notify('error', 'Hata', err instanceof Error ? err.message : undefined);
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
            Depo stok seviyeleri, kritik uyarı eşikleri ve hareket tarihçesi
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Yeni Stok Kartı
        </button>
      </div>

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
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setAmount('1');
                            setReason('');
                            setAdjustTarget({ item, type: 'in' });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950 transition cursor-pointer"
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950 transition cursor-pointer"
                        >
                          <ArrowDownCircle className="w-3.5 h-3.5" />
                          Çıkış
                        </button>
                        <button
                          onClick={() => openHistory(item)}
                          title="Hareket Geçmişi"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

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
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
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

      {/* New Inventory Card Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Yeni Sarf Malzeme Kartı"
        subtitle="Depo ve kritik eşik takibi için yeni sarf kalemi tanımlayın"
      >
        <form onSubmit={handleAdd} className="space-y-4">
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
                {INV_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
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
                Şube
              </label>
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option>İstanbul Merkez</option>
                <option>Ankara Şube</option>
                <option>İzmir Depo</option>
              </select>
            </div>
            <div>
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
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 cursor-pointer"
            >
              Stok Kartını Aç
            </button>
          </div>
        </form>
      </Modal>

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
