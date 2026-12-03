import { useState } from 'react';
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, Plus } from 'lucide-react';
import type { InventoryItem } from '../types';
import { api, formatTRY } from '../api';
import { Modal } from '../components/Modal';

const INV_CATEGORIES = [
  'Kırtasiye',
  'Yazıcı & Toner',
  'IT Aksesuar',
  'Kablo & Bağlantı',
  'Temizlik & Ofis'
];

export function InventoryPage({
  items,
  onRefresh
}: {
  items: InventoryItem[];
  onRefresh: () => Promise<void>;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<{
    item: InventoryItem;
    type: 'in' | 'out';
  } | null>(null);
  const [amount, setAmount] = useState('1');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: 'Kırtasiye',
    quantity: '10',
    min_quantity: '5',
    unit: 'Adet',
    unit_price: '',
    location: 'Ana Depo - Raf A1'
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.createInventoryItem({
        ...form,
        quantity: Number(form.quantity) || 0,
        min_quantity: Number(form.min_quantity) || 5,
        unit_price: Number(form.unit_price) || 0
      });
      setAddOpen(false);
      setForm({
        sku: '',
        name: '',
        category: 'Kırtasiye',
        quantity: '10',
        min_quantity: '5',
        unit: 'Adet',
        unit_price: '',
        location: 'Ana Depo - Raf A1'
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt oluşturulamadı.');
    }
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;
    setError('');
    try {
      await api.adjustInventory(adjustTarget.item.id, {
        type: adjustTarget.type,
        amount: Number(amount),
        reason
      });
      setAdjustTarget(null);
      setAmount('1');
      setReason('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stok güncellenemedi.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Envanter & Sarf Malzeme Stokları</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tüketilen ofis/IT sarf malzemelerini takip edin; minimum seviyenin altına düşünce uyarı alın.
          </p>
        </div>
        <button
          onClick={() => {
            setError('');
            setAddOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Yeni Stok Kartı
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Malzeme Adı</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Depo Konumu</th>
                <th className="px-4 py-3">Mevcut Stok</th>
                <th className="px-4 py-3 text-right">Birim Fiyat</th>
                <th className="px-4 py-3 text-right">Stok Hareketi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const isLow = item.quantity <= item.min_quantity;
                return (
                  <tr
                    key={item.id}
                    className={`transition ${isLow ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50/70'}`}
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-700 whitespace-nowrap">
                      {item.sku}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        {item.name}
                        {isLow && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertTriangle className="w-3 h-3" />
                            Kritik Stok
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{item.category}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{item.location}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-sm font-bold ${isLow ? 'text-rose-700' : 'text-slate-900'}`}
                      >
                        {item.quantity} {item.unit}
                      </span>
                      <span className="text-xs text-slate-400 ml-1.5">
                        (Min: {item.min_quantity})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {formatTRY(item.unit_price)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setError('');
                            setAmount('1');
                            setReason('');
                            setAdjustTarget({ item, type: 'in' });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition cursor-pointer"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          Giriş
                        </button>
                        <button
                          onClick={() => {
                            setError('');
                            setAmount('1');
                            setReason('');
                            setAdjustTarget({ item, type: 'out' });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
                        >
                          <ArrowDownCircle className="w-3.5 h-3.5" />
                          Çıkış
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
        title={adjustTarget?.type === 'in' ? 'Stok Girişi (+)' : 'Stok Çıkışı (-)'}
        subtitle={
          adjustTarget
            ? `${adjustTarget.item.sku} — ${adjustTarget.item.name} (Mevcut: ${adjustTarget.item.quantity} ${adjustTarget.item.unit})`
            : ''
        }
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Miktar ({adjustTarget?.item.unit}) *
            </label>
            <input
              type="number"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Açıklama / Departman Notu
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                adjustTarget?.type === 'in'
                  ? 'Örn: Tedarikçi faturası #4421 ile depoya alındı'
                  : 'Örn: Yazılım ekibine teslim edildi'
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer ${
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

      {/* New Inventory Item Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Yeni Sarf Malzeme Kartı"
        subtitle="Depoda takip edilecek yeni sarf malzemeyi tanımlayın"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Malzeme Adı *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Örn: HDMI 2.1 Kablo (2 Metre)"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stok Kodu (Opsiyonel)
              </label>
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="Otomatik SRF-XXX"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                {INV_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Başlangıç Adedi
              </label>
              <input
                type="number"
                min="0"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kritik Uyarı Seviyesi
              </label>
              <input
                type="number"
                min="0"
                value={form.min_quantity}
                onChange={(e) => setForm({ ...form, min_quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Birim</label>
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="Adet, Paket, Kutu..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Birim Fiyat (₺)
              </label>
              <input
                type="number"
                min="0"
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Depo / Raf Konumu *
              </label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              Stok Kartını Aç
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
