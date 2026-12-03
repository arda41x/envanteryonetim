import { useState } from 'react';
import {
  Download,
  Plus,
  QrCode,
  Search,
  Trash2,
  UserCheck
} from 'lucide-react';
import type { Asset } from '../types';
import { api, formatTRY } from '../api';
import { AssetStatusBadge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { AssetLabelModal } from '../components/AssetLabelModal';

const CATEGORIES = [
  'Bilgisayar & IT',
  'Elektronik',
  'Mobil Cihaz',
  'Ofis Mobilyası',
  'Araç & Ekipman',
  'Diğer'
];

export function AssetsPage({
  assets,
  onRefresh
}: {
  assets: Asset[];
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [addOpen, setAddOpen] = useState(false);
  const [labelAsset, setLabelAsset] = useState<Asset | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'Bilgisayar & IT',
    brand: '',
    model: '',
    serial_number: '',
    purchase_date: new Date().toISOString().slice(0, 10),
    purchase_price: '',
    warranty_end: '',
    location: 'Ana IT Deposu',
    notes: ''
  });

  const filtered = assets.filter((a) => {
    if (category !== 'all' && a.category !== category) return false;
    if (status !== 'all' && a.status !== status) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${a.code} ${a.name} ${a.brand} ${a.model} ${a.serial_number} ${a.location} ${a.assigned_employee_name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.createAsset({
        ...form,
        purchase_price: Number(form.purchase_price) || 0
      });
      setAddOpen(false);
      setForm({
        code: '',
        name: '',
        category: 'Bilgisayar & IT',
        brand: '',
        model: '',
        serial_number: '',
        purchase_date: new Date().toISOString().slice(0, 10),
        purchase_price: '',
        warranty_end: '',
        location: 'Ana IT Deposu',
        notes: ''
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt eklenemedi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(asset: Asset) {
    if (!window.confirm(`${asset.code} (${asset.name}) demirbaşını silmek istediğinize emin misiniz?`)) {
      return;
    }
    await api.deleteAsset(asset.id);
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Demirbaş Listesi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Şirkete kayıtlı tüm sabit varlıklar, seri numaraları, değerleri ve konumları
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/export/assets.csv"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition"
          >
            <Download className="w-4 h-4" />
            Excel / CSV İndir
          </a>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Yeni Demirbaş Ekle
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kod, ürün adı, marka, seri no veya personel ara..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <option value="all">Tüm Kategoriler</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <option value="all">Tüm Durumlar</option>
          <option value="assigned">Zimmetli</option>
          <option value="available">Depoda / Müsait</option>
          <option value="maintenance">Bakımda / Arızalı</option>
          <option value="retired">Hurda / Kullanım Dışı</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Kod</th>
                <th className="px-4 py-3">Demirbaş / Marka</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Seri No</th>
                <th className="px-4 py-3">Konum & Zimmetli</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3 text-right">Değer</th>
                <th className="px-4 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/80 transition">
                  <td className="px-4 py-3.5 font-mono text-xs font-bold text-indigo-700 whitespace-nowrap">
                    {a.code}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">{a.name}</div>
                    <div className="text-xs text-slate-500">
                      {a.brand} · {a.model}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                    {a.category}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {a.serial_number}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-xs text-slate-700">{a.location}</div>
                    {a.assigned_employee_name ? (
                      <div className="inline-flex items-center gap-1 text-[11px] text-indigo-600 font-medium mt-0.5">
                        <UserCheck className="w-3 h-3" />
                        {a.assigned_employee_name}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 mt-0.5">Zimmetsiz</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <AssetStatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-slate-800 whitespace-nowrap">
                    {formatTRY(a.purchase_price)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setLabelAsset(a)}
                        title="Barkod / Demirbaş Etiketi"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(a)}
                        title="Kaydı Sil"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400 text-sm">
                    Aramanızla eşleşen demirbaş kaydı bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Asset Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Yeni Demirbaş Kaydı"
        subtitle="Sisteme yeni bir şirket varlığı ekleyin (kod boş bırakılırsa otomatik üretilir)"
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Demirbaş Adı *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Örn: MacBook Pro 16 M4"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Demirbaş Kodu (Opsiyonel)
              </label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="Boş bırakılırsa DMB-2026-XXX"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Marka *</label>
              <input
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Örn: Apple, Dell, HP"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Model</label>
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="Örn: A2991"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Seri No *</label>
              <input
                required
                value={form.serial_number}
                onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                placeholder="Örn: SN-88219402"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alım Fiyatı (₺)
              </label>
              <input
                type="number"
                min="0"
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                placeholder="45000"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Konum *</label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Örn: Merkez Ofis - 3. Kat"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alım Tarihi</label>
              <input
                type="date"
                value={form.purchase_date}
                onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Garanti Bitiş
              </label>
              <input
                type="date"
                value={form.warranty_end}
                onChange={(e) => setForm({ ...form, warranty_end: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notlar</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Teknik özellikler, aksesuar bilgisi vb."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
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
              disabled={saving}
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Kaydediliyor...' : 'Demirbaşı Kaydet'}
            </button>
          </div>
        </form>
      </Modal>

      <AssetLabelModal asset={labelAsset} onClose={() => setLabelAsset(null)} />
    </div>
  );
}
