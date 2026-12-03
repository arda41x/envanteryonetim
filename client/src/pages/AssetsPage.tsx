import { useMemo, useState } from 'react';
import {
  ArchiveX,
  ArrowUpDown,
  Download,
  Eye,
  Plus,
  Search,
  Trash2,
  UserCheck
} from 'lucide-react';
import type { Asset } from '../types';
import { api, formatTRY } from '../api';
import { AssetStatusBadge } from '../components/Badge';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

const CATEGORIES = [
  'Bilgisayar & IT',
  'Elektronik',
  'Mobil Cihaz',
  'Ofis Mobilyası',
  'Araç & Ekipman',
  'Diğer'
];

const BRANCHES = ['İstanbul Merkez', 'Ankara Şube', 'İzmir Depo'];

export function AssetsPage({
  assets,
  selectedBranch,
  onRefresh,
  onOpenAsset
}: {
  assets: Asset[];
  selectedBranch: string;
  onRefresh: () => Promise<void>;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState<'code' | 'purchase_price' | 'purchase_date'>('code');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);
  const [bulkAction, setBulkAction] = useState<'retire' | 'delete' | null>(null);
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
    useful_life_years: '4',
    warranty_end: '',
    supplier: '',
    invoice_no: '',
    branch: 'İstanbul Merkez',
    location: 'IT Ana Depo',
    notes: ''
  });

  const filtered = useMemo(() => {
    const list = assets.filter((a) => {
      if (selectedBranch !== 'all' && a.branch !== selectedBranch) return false;
      if (category !== 'all' && a.category !== category) return false;
      if (status !== 'all' && a.status !== status) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${a.code} ${a.name} ${a.brand} ${a.model} ${a.serial_number} ${a.invoice_no} ${a.supplier} ${a.location} ${a.assigned_employee_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'purchase_price') return (a.purchase_price - b.purchase_price) * mul;
      if (sortBy === 'purchase_date') return a.purchase_date.localeCompare(b.purchase_date) * mul;
      return a.code.localeCompare(b.code) * mul;
    });
  }, [assets, selectedBranch, category, status, search, sortBy, sortDir]);

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAll() {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((a) => a.id));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await api.createAsset({
        ...form,
        purchase_price: Number(form.purchase_price) || 0,
        useful_life_years: Number(form.useful_life_years) || 4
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
        useful_life_years: '4',
        warranty_end: '',
        supplier: '',
        invoice_no: '',
        branch: 'İstanbul Merkez',
        location: 'IT Ana Depo',
        notes: ''
      });
      notify('success', 'Demirbaş kaydedildi', `${created.code} — ${created.name}`);
      await onRefresh();
    } catch (err) {
      notify('error', 'Kayıt eklenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.deleteAsset(deleteTarget.id);
      notify('success', 'Demirbaş silindi', `${deleteTarget.code} envanterden kaldırıldı.`);
      setDeleteTarget(null);
      setSelectedIds((p) => p.filter((x) => x !== deleteTarget.id));
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleBulkConfirm() {
    if (!bulkAction || selectedIds.length === 0) return;
    setSaving(true);
    try {
      await api.bulkAssets(selectedIds, bulkAction);
      notify(
        'success',
        'Toplu işlem tamamlandı',
        `${selectedIds.length} demirbaş ${bulkAction === 'retire' ? 'hurdaya ayrıldı' : 'silindi'}.`
      );
      setSelectedIds([]);
      setBulkAction(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Demirbaş Kayıtları
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Detay, amortisman ve QR etiketini görmek için herhangi bir satıra tıklayın ({filtered.length} kayıt)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/export/assets.csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
          >
            <Download className="w-3.5 h-3.5" />
            CSV İndir
          </a>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Demirbaş
          </button>
        </div>
      </div>

      {/* Filters + Bulk Bar */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-3.5 flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kod, ürün, marka, seri no, fatura no veya personel ara..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200"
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
            className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="assigned">Zimmetli</option>
            <option value="available">Depoda</option>
            <option value="maintenance">Serviste</option>
            <option value="retired">Hurda</option>
          </select>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-blue-950 text-white flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold">{selectedIds.length} demirbaş seçildi</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBulkAction('retire')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
            >
              <ArchiveX className="w-3.5 h-3.5" />
              Hurdaya Ayır
            </button>
            <button
              onClick={() => setBulkAction('delete')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Seçilenleri Sil
            </button>
          </div>
        </div>
      )}

      {/* Enterprise Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50/90 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
              <tr>
                <th className="px-3.5 py-3 w-9">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleSelectAll}
                    className="rounded border-zinc-300 dark:border-zinc-700 cursor-pointer"
                  />
                </th>
                <th className="px-3.5 py-3">
                  <button
                    onClick={() => toggleSort('code')}
                    className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    Kod <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3.5 py-3">Varlık & Seri No</th>
                <th className="px-3.5 py-3">Şube / Zimmetli</th>
                <th className="px-3.5 py-3">Durum</th>
                <th className="px-3.5 py-3 text-right">
                  <button
                    onClick={() => toggleSort('purchase_price')}
                    className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    Defter / Alım <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3.5 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {filtered.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => onOpenAsset(a.id)}
                  className="hover:bg-zinc-50/90 dark:hover:bg-zinc-800/40 transition cursor-pointer group"
                >
                  <td
                    className="px-3.5 py-3"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(a.id)}
                      onChange={() => toggleSelect(a.id)}
                      className="rounded border-zinc-300 dark:border-zinc-700 cursor-pointer"
                    />
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {a.code}
                    </div>
                    <div className="text-[10px] text-zinc-400">{a.category}</div>
                  </td>
                  <td className="px-3.5 py-3 min-w-[200px]">
                    <div className="font-semibold text-zinc-950 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                      {a.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                      {a.brand} · {a.serial_number}
                    </div>
                  </td>
                  <td className="px-3.5 py-3 min-w-[160px]">
                    <div className="text-zinc-700 dark:text-zinc-300 font-medium">{a.branch}</div>
                    {a.assigned_employee_name ? (
                      <div className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 font-medium mt-0.5">
                        <UserCheck className="w-3 h-3" />
                        {a.assigned_employee_name}
                      </div>
                    ) : (
                      <div className="text-[11px] text-zinc-400 mt-0.5">{a.location}</div>
                    )}
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <AssetStatusBadge status={a.status} />
                  </td>
                  <td className="px-3.5 py-3 text-right whitespace-nowrap tabular-nums">
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {formatTRY(a.depreciation?.bookValue ?? a.purchase_price)}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      Alım: {formatTRY(a.purchase_price)}
                    </div>
                  </td>
                  <td
                    className="px-3.5 py-3 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => onOpenAsset(a.id)}
                        title="Detay & QR Etiketi"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(a)}
                        title="Sil"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-zinc-400">
                    Kriterlere uygun demirbaş kaydı bulunamadı.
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
        title="Yeni Kurumsal Demirbaş Kaydı"
        subtitle="Fatura, garanti ve amortisman ömrü bilgilerini girerek varlık kartı oluşturun"
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Demirbaş Adı *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder='Örn: MacBook Pro 16" M4 Pro'
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Demirbaş Kodu (Opsiyonel)
              </label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="Otomatik üretilir"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kategori *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Marka *
              </label>
              <input
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Apple, Dell, HP..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Model
              </label>
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Seri Numarası *
              </label>
              <input
                required
                value={form.serial_number}
                onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Tedarikçi Firma
              </label>
              <input
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                placeholder="Örn: Arena Bilgisayar A.Ş."
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Fatura No
              </label>
              <input
                value={form.invoice_no}
                onChange={(e) => setForm({ ...form, invoice_no: e.target.value })}
                placeholder="FTR-2026-XXXXX"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Alım Tutarı (₺)
              </label>
              <input
                type="number"
                min="0"
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                placeholder="65000"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Alım Tarihi
              </label>
              <input
                type="date"
                value={form.purchase_date}
                onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Garanti Bitiş
              </label>
              <input
                type="date"
                value={form.warranty_end}
                onChange={(e) => setForm({ ...form, warranty_end: e.target.value })}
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
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Konum / Oda *
              </label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Faydalı Ömür (Amortisman Yılı)
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={form.useful_life_years}
                onChange={(e) => setForm({ ...form, useful_life_years: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Notlar
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
              disabled={saving}
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Kaydediliyor...' : 'Varlık Kartını Oluştur'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Demirbaş Kaydını Sil"
        message={`${deleteTarget?.code} (${deleteTarget?.name}) kaydını ve ilişkili geçmişini kalıcı olarak silmek istediğinize emin misiniz?`}
        confirmLabel="Kalıcı Olarak Sil"
        danger
        loading={saving}
      />

      <ConfirmModal
        open={!!bulkAction}
        onClose={() => setBulkAction(null)}
        onConfirm={handleBulkConfirm}
        title={bulkAction === 'retire' ? 'Toplu Hurda İşlemi' : 'Toplu Silme İşlemi'}
        message={`Seçili ${selectedIds.length} adet demirbaş için bu işlemi onaylıyor musunuz?`}
        confirmLabel={bulkAction === 'retire' ? 'Hurdaya Ayır' : 'Seçilenleri Sil'}
        danger={bulkAction === 'delete'}
        loading={saving}
      />
    </div>
  );
}
