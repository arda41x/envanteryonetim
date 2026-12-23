import { useMemo, useState } from 'react';
import { formatMoneyInput, parseMoneyInput } from '../utils/formatInputs';
import {
  ArchiveX,
  Armchair,
  ArrowUpDown,
  Car,
  Download,
  Eye,
  Laptop,
  LayoutGrid,
  List,
  Monitor,
  Package,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Server,
  Smartphone,
  Trash2,
  Upload,
  UserCheck,
  Wrench
} from 'lucide-react';
import type { Asset, CompanySettings, Employee, Supplier } from '../types';
import { api, formatTRY, getOrgLists } from '../api';
import { AssetStatusBadge } from '../components/Badge';
import { BulkQrPrintModal } from '../components/BulkQrPrintModal';
import { ConfirmModal, Modal } from '../components/Modal';
import { CsvImportModal } from '../components/CsvImportModal';
import { useToast } from '../components/Toast';

function AssetThumb({ asset, size = 'sm' }: { asset: Asset; size?: 'sm' | 'md' }) {
  const url = asset.image_url || '';
  const isRealPhoto = url && !url.endsWith('.svg');
  const dim = size === 'md' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-lg';

  if (isRealPhoto) {
    return (
      <img
        src={url}
        alt={asset.name}
        className={`${dim} object-cover border border-zinc-200 dark:border-white/10 shrink-0 bg-zinc-950`}
      />
    );
  }

  const lower = `${asset.category} ${asset.name}`.toLowerCase();
  let Icon = Package;
  let tone = 'bg-blue-500/10 text-blue-500 border-blue-500/20';
  if (lower.includes('araç') || lower.includes('megane') || lower.includes('clio')) {
    Icon = Car;
    tone = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  } else if (lower.includes('monitör') || lower.includes('monitor') || lower.includes('ekran')) {
    Icon = Monitor;
    tone = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
  } else if (lower.includes('sunucu') || lower.includes('ups') || lower.includes('fortigate') || lower.includes('elektronik') || lower.includes('yazıcı') || lower.includes('projeksiyon')) {
    Icon = Server;
    tone = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
  } else if (lower.includes('mobil') || lower.includes('iphone') || lower.includes('ipad') || lower.includes('terminal')) {
    Icon = Smartphone;
    tone = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  } else if (lower.includes('koltuk') || lower.includes('mobilya')) {
    Icon = Armchair;
    tone = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
  } else if (lower.includes('bilgisayar') || lower.includes('macbook') || lower.includes('thinkpad') || lower.includes('dell')) {
    Icon = Laptop;
    tone = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
  }

  return (
    <div className={`${dim} border flex items-center justify-center shrink-0 ${tone}`}>
      <Icon className={size === 'md' ? 'w-5 h-5' : 'w-4 h-4'} />
    </div>
  );
}

function getWarrantyBadge(warrantyEnd?: string) {
  if (!warrantyEnd) return { label: 'Belirtilmemiş', cls: 'text-zinc-500' };
  const days = Math.ceil((new Date(warrantyEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (Number.isNaN(days)) return { label: warrantyEnd, cls: 'text-zinc-400' };
  if (days < 0) return { label: `Süresi Doldu (${warrantyEnd})`, cls: 'text-rose-400' };
  if (days <= 30) return { label: `${days} gün kaldı`, cls: 'text-amber-400 font-semibold' };
  return { label: warrantyEnd, cls: 'text-zinc-400' };
}

export function AssetsPage({
  assets,
  employees,
  selectedBranch,
  isAdmin,
  settings,
  suppliers,
  onRefresh,
  onOpenAsset
}: {
  assets: Asset[];
  employees: Employee[];
  selectedBranch: string;
  isAdmin: boolean;
  settings: CompanySettings | null;
  suppliers: Supplier[];
  onRefresh: () => Promise<void>;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const { branches: BRANCHES, categories: CATEGORIES } = getOrgLists(settings);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [warrantyFilter, setWarrantyFilter] = useState<'all' | 'expiring30' | 'expired'>('all');
  const [sortBy, setSortBy] = useState<'code' | 'purchase_price' | 'purchase_date'>('code');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [bulkQrOpen, setBulkQrOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);
  const [bulkAction, setBulkAction] = useState<'retire' | 'delete' | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    code: '',
    name: '',
    category: CATEGORIES[0] || 'Bilgisayar & IT',
    brand: '',
    model: '',
    serial_number: '',
    image_url: '',
    purchase_date: new Date().toISOString().slice(0, 10),
    purchase_price: '',
    useful_life_years: '4',
    warranty_end: '',
    supplier: '',
    invoice_no: '',
    branch: BRANCHES[0] || 'İstanbul Merkez',
    location: 'IT Ana Depo',
    tag_code: '',
    sim_or_plate: '',
    notes: ''
  });

  const filtered = useMemo(() => {
    const now = Date.now();
    const list = assets.filter((a) => {
      if (selectedBranch !== 'all' && a.branch !== selectedBranch) return false;
      if (category !== 'all' && a.category !== category) return false;
      if (status !== 'all' && a.status !== status) return false;
      if (assigneeFilter !== 'all' && String(a.assigned_employee_id ?? '') !== assigneeFilter) {
        return false;
      }
      if (warrantyFilter !== 'all') {
        if (!a.warranty_end) return false;
        const diffDays = Math.ceil((new Date(a.warranty_end).getTime() - now) / (1000 * 60 * 60 * 24));
        if (warrantyFilter === 'expiring30' && (diffDays < 0 || diffDays > 30)) return false;
        if (warrantyFilter === 'expired' && diffDays >= 0) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${a.code} ${a.name} ${a.brand} ${a.model} ${a.serial_number} ${a.tag_code || ''} ${a.sim_or_plate || ''} ${a.invoice_no} ${a.supplier} ${a.location} ${a.assigned_employee_name || ''}`.toLowerCase();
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
  }, [assets, selectedBranch, category, status, assigneeFilter, warrantyFilter, search, sortBy, sortDir]);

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

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await api.uploadImage(dataUrl);
      setForm((prev) => ({ ...prev, image_url: res.url }));
      notify('success', 'Fotoğraf yüklendi', 'Görsel demirbaş kartına eklendi.');
    } catch (err) {
      notify('error', 'Fotoğraf yüklenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setUploading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await api.createAsset({
        ...form,
        purchase_price: parseMoneyInput(form.purchase_price),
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
        image_url: '',
        purchase_date: new Date().toISOString().slice(0, 10),
        purchase_price: '',
        useful_life_years: '4',
        warranty_end: '',
        supplier: '',
        invoice_no: '',
        branch: BRANCHES[0] || 'İstanbul Merkez',
        location: 'IT Ana Depo',
        tag_code: '',
        sim_or_plate: '',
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
    } catch (err) {
      notify('error', 'Silinemedi', err instanceof Error ? err.message : undefined);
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

  const scopedAssets = useMemo(
    () => assets.filter((a) => selectedBranch === 'all' || a.branch === selectedBranch),
    [assets, selectedBranch]
  );

  const summary = useMemo(() => {
    let assigned = 0;
    let available = 0;
    let maintenance = 0;
    let totalBook = 0;
    for (const a of scopedAssets) {
      if (a.status === 'assigned') assigned++;
      else if (a.status === 'available') available++;
      else if (a.status === 'maintenance' || a.status === 'lost') maintenance++;
      totalBook += Number(a.depreciation?.bookValue ?? a.purchase_price ?? 0);
    }
    return { total: scopedAssets.length, assigned, available, maintenance, totalBook };
  }, [scopedAssets]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    category !== 'all' ||
    status !== 'all' ||
    assigneeFilter !== 'all' ||
    warrantyFilter !== 'all';

  function resetFilters() {
    setSearch('');
    setCategory('all');
    setStatus('all');
    setAssigneeFilter('all');
    setWarrantyFilter('all');
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Demirbaş Kataloğu
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Seri no, zimmet, garanti ve amortisman kayıtlarını yönetin ({filtered.length} / {scopedAssets.length} varlık)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <button
              onClick={() => setViewMode('table')}
              title="Tablo Görünümü"
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Liste
            </button>
            <button
              onClick={() => setViewMode('grid')}
              title="Kompakt Kart Görünümü"
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kart
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBulkQrOpen(true)}
            disabled={filtered.length === 0}
            className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition cursor-pointer disabled:opacity-40"
          >
            <QrCode className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            {selectedIds.length > 0
              ? `QR Etiketleri (${selectedIds.length})`
              : 'QR Baskı'}
          </button>
          <a
            href="/api/export/assets.csv"
            className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            CSV İndir
          </a>
          {isAdmin && (
            <button
              onClick={() => setImportOpen(true)}
              className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/50 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              İçe Aktar
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setAddOpen(true)}
              className="whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              Yeni Demirbaş
            </button>
          )}
        </div>
      </div>

      {/* Quick KPI Filter Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Toplam Varlık',
            val: `${summary.total} Kayıt`,
            sub: isAdmin ? `Net Değer: ${formatTRY(summary.totalBook)}` : 'Tüm kayıtlar',
            filterStatus: 'all',
            tone: 'border-zinc-200/90 dark:border-white/[0.08]'
          },
          {
            label: 'Personelde Zimmetli',
            val: `${summary.assigned} Adet`,
            sub: 'Aktif kullanımda',
            filterStatus: 'assigned',
            tone: status === 'assigned' ? 'border-blue-500/60 bg-blue-500/5' : 'border-zinc-200/90 dark:border-white/[0.08]'
          },
          {
            label: 'Depoda Müsait',
            val: `${summary.available} Adet`,
            sub: 'Zimmete hazır stok',
            filterStatus: 'available',
            tone: status === 'available' ? 'border-emerald-500/60 bg-emerald-500/5' : 'border-zinc-200/90 dark:border-white/[0.08]'
          },
          {
            label: 'Serviste / İşlemde',
            val: `${summary.maintenance} Adet`,
            sub: 'Bakım veya inceleme',
            filterStatus: 'maintenance',
            tone: status === 'maintenance' ? 'border-amber-500/60 bg-amber-500/5' : 'border-zinc-200/90 dark:border-white/[0.08]'
          }
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => setStatus(card.filterStatus === status ? 'all' : card.filterStatus)}
            className={`text-left p-3.5 rounded-xl bg-white dark:bg-[#161C24] border hover:border-blue-500/40 transition cursor-pointer ${card.tone}`}
          >
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{card.label}</div>
            <div className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 mt-0.5 tabular-nums">
              {card.val}
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5 truncate">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-3 flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kod, ürün, marka, seri no, barkod, plaka veya personel ara..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0F1419] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1419] text-zinc-700 dark:text-zinc-200"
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
            className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1419] text-zinc-700 dark:text-zinc-200"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="assigned">Zimmetli</option>
            <option value="available">Depoda</option>
            <option value="maintenance">Serviste</option>
            <option value="lost">Kayıp / Çalıntı</option>
            <option value="retired">Hurda</option>
          </select>
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1419] text-zinc-700 dark:text-zinc-200"
          >
            <option value="all">Tüm Personeller</option>
            {employees.map((e) => (
              <option key={e.id} value={String(e.id)}>
                {e.full_name}
              </option>
            ))}
          </select>
          <select
            value={warrantyFilter}
            onChange={(e) =>
              setWarrantyFilter(e.target.value as 'all' | 'expiring30' | 'expired')
            }
            className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1419] text-zinc-700 dark:text-zinc-200"
          >
            <option value="all">Garanti: Tümü</option>
            <option value="expiring30">30 Gün İçinde Bitecek</option>
            <option value="expired">Garantisi Bitmiş</option>
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-2.5 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Temizle
            </button>
          )}
        </div>
      </div>

      {isAdmin && selectedIds.length > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-blue-950/90 border border-blue-500/30 text-white flex items-center justify-between gap-3 text-xs">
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

      {/* TABLE VIEW (DEFAULT ENTERPRISE REGISTRY) OR COMPACT HORIZONTAL CARDS */}
      {viewMode === 'table' ? (
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50/90 dark:bg-[#0F1419] border-b border-zinc-200 dark:border-white/[0.07] text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                <tr>
                  {isAdmin && (
                    <th className="px-3.5 py-3 w-9">
                      <input
                        type="checkbox"
                        checked={filtered.length > 0 && selectedIds.length === filtered.length}
                        onChange={toggleSelectAll}
                        className="rounded border-zinc-300 dark:border-zinc-700 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="px-2.5 py-3">
                    <button
                      onClick={() => toggleSort('code')}
                      className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Demirbaş / Seri No <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-2.5 py-3">Kategori & Şube</th>
                  <th className="px-2.5 py-3 hidden lg:table-cell">Tedarikçi & Fatura</th>
                  <th className="px-2.5 py-3">Zimmetli / Konum</th>
                  <th className="px-2.5 py-3 hidden lg:table-cell">Garanti</th>
                  <th className="px-2.5 py-3">Durum</th>
                  {isAdmin && (
                    <th className="px-2.5 py-3 text-right">
                      <button
                        onClick={() => toggleSort('purchase_price')}
                        className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                      >
                        Net Değer <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  )}
                  <th className="px-2.5 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                {filtered.map((a) => {
                  const warranty = getWarrantyBadge(a.warranty_end);
                  return (
                    <tr
                      key={a.id}
                      onClick={() => onOpenAsset(a.id)}
                      className="hover:bg-zinc-50/90 dark:hover:bg-white/[0.025] transition cursor-pointer group"
                    >
                      {isAdmin && (
                        <td className="px-3.5 py-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(a.id)}
                            onChange={() => toggleSelect(a.id)}
                            className="rounded border-zinc-300 dark:border-zinc-700 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="px-2.5 py-3 min-w-[210px] max-w-[290px]">
                        <div className="flex items-center gap-2.5">
                          <AssetThumb asset={a} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[11px] font-bold text-[#059669] dark:text-[#34D399] shrink-0">
                                {a.code}
                              </span>
                              <span className="font-semibold text-zinc-950 dark:text-zinc-100 truncate group-hover:text-blue-400 transition">
                                {a.name}
                              </span>
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono truncate mt-0.5">
                              {a.brand} · SN: {a.serial_number}
                              {a.tag_code ? ` · QR: ${a.tag_code}` : ''}
                              {a.sim_or_plate ? ` · ${a.sim_or_plate}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2.5 py-3 whitespace-nowrap">
                        <div className="text-zinc-800 dark:text-zinc-200 font-medium">{a.category}</div>
                        <div className="text-[11px] text-zinc-500">{a.branch}</div>
                      </td>
                      <td className="px-2.5 py-3 whitespace-nowrap hidden lg:table-cell">
                        <div className="text-zinc-800 dark:text-zinc-200 font-medium truncate max-w-[160px]">
                          {a.supplier || 'Belirtilmedi'}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-500">
                          {a.invoice_no || '-'}
                        </div>
                      </td>
                      <td className="px-2.5 py-3 min-w-[125px]">
                        {a.assigned_employee_name ? (
                          <div className="inline-flex items-center gap-1.5 text-xs text-[#059669] dark:text-[#34D399] font-semibold">
                            <UserCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>{a.assigned_employee_name}</span>
                          </div>
                        ) : (
                          <div className="text-xs text-zinc-500 dark:text-zinc-400">{a.location}</div>
                        )}
                      </td>
                      <td className="px-2.5 py-3 whitespace-nowrap text-[11px] hidden lg:table-cell">
                        <span className={warranty.cls}>{warranty.label}</span>
                      </td>
                      <td className="px-2.5 py-3 whitespace-nowrap">
                        <AssetStatusBadge status={a.status} />
                      </td>
                      {isAdmin && (
                        <td className="px-2.5 py-3 text-right whitespace-nowrap tabular-nums">
                          <div className="font-bold text-zinc-900 dark:text-zinc-100">
                            {formatTRY(a.depreciation?.bookValue ?? a.purchase_price)}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            Alım: {formatTRY(a.purchase_price)}
                          </div>
                        </td>
                      )}
                      <td
                        className="px-2.5 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onOpenAsset(a.id)}
                            title="Detay & QR"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(a)}
                              title="Sil"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 9 : 8} className="py-12 text-center text-xs text-zinc-500">
                      Kriterlere uygun demirbaş kaydı bulunamadı.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* COMPACT ENTERPRISE CARD VIEW (No giant stretched SVG banners) */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((a) => {
            const warranty = getWarrantyBadge(a.warranty_end);
            return (
              <div
                key={a.id}
                onClick={() => onOpenAsset(a.id)}
                className="group bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] hover:border-blue-500/50 transition p-4 cursor-pointer flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AssetThumb asset={a} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#059669] dark:text-[#34D399]">
                          {a.code}
                        </span>
                        <span className="text-[10px] text-zinc-500 truncate">{a.branch}</span>
                      </div>
                      <h3 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5 truncate group-hover:text-blue-400 transition">
                        {a.name}
                      </h3>
                      <div className="text-[11px] text-zinc-500 font-mono truncate">
                        {a.brand} · SN: {a.serial_number}
                      </div>
                    </div>
                  </div>
                  <AssetStatusBadge status={a.status} />
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    {a.assigned_employee_name ? (
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#059669] dark:text-[#34D399] truncate">
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{a.assigned_employee_name}</span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-zinc-400 truncate block">{a.location}</span>
                    )}
                    <div className={`text-[10px] mt-0.5 ${warranty.cls}`}>Garanti: {warranty.label}</div>
                  </div>
                  {isAdmin && (
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-extrabold text-zinc-950 dark:text-zinc-100">
                        {formatTRY(a.depreciation?.bookValue ?? a.purchase_price)}
                      </div>
                      <div className="text-[10px] text-zinc-500">Alım: {formatTRY(a.purchase_price)}</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-xs text-zinc-400">
              Kriterlere uygun demirbaş kaydı bulunamadı.
            </div>
          )}
        </div>
      )}

      {/* Add Asset Modal with Real Photo Upload */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Yeni Kurumsal Demirbaş Kaydı"
        subtitle="Ürün fotoğrafı yükleyebilir, fatura ve amortisman bilgilerini tanımlayabilirsiniz"
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {/* Photo upload strip */}
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-zinc-50 dark:bg-[#0F1419] border border-zinc-200 dark:border-zinc-800">
            <img
              src={form.image_url || '/products/laptop.jpg'}
              alt="Önizleme"
              className="w-16 h-16 rounded-xl object-cover border border-zinc-200 dark:border-zinc-800 bg-[#0B0C10]"
            />
            <div className="flex-1">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Demirbaş Fotoğrafı
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                PNG, JPG veya WebP (maks. 5 MB). Yüklemezseniz kategori görseli atanır.
              </div>
              <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500 transition cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-blue-500" />
                {uploading ? 'Yükleniyor...' : 'Bilgisayardan Fotoğraf Seç'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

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
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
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
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Kategori *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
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
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Model
              </label>
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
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
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Tedarikçi
              </label>
              <input
                list="asset-suppliers-list"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
              <datalist id="asset-suppliers-list">
                {suppliers.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Fatura No
              </label>
              <input
                value={form.invoice_no}
                onChange={(e) => setForm({ ...form, invoice_no: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Alım Tutarı (₺)
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Örn: 45.000"
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: formatMoneyInput(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şube
              </label>
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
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
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Barkod / NFC / RFID Kodu
              </label>
              <input
                value={form.tag_code}
                onChange={(e) => setForm({ ...form, tag_code: e.target.value })}
                placeholder="Örn: NFC-88412"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                SIM Hat / IMEI / Araç Plakası
              </label>
              <input
                value={form.sim_or_plate}
                onChange={(e) => setForm({ ...form, sim_or_plate: e.target.value })}
                placeholder="Örn: 0532 xxx xx xx veya 34 ABC 123"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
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
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] cursor-pointer"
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
        message={`${deleteTarget?.code} (${deleteTarget?.name}) kaydını kalıcı olarak silmek istediğinize emin misiniz?`}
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

      <CsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={onRefresh}
      />

      <BulkQrPrintModal
        open={bulkQrOpen}
        assets={
          selectedIds.length > 0
            ? filtered.filter((a) => selectedIds.includes(a.id))
            : filtered
        }
        settings={settings}
        onClose={() => setBulkQrOpen(false)}
      />
    </div>
  );
}
