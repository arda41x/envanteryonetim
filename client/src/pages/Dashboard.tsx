import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Boxes,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  Landmark,
  Layers,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  Truck,
  UserCheck,
  Wrench
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type {
  Asset,
  AssetRequest,
  Assignment,
  DashboardData,
  Shipment,
  SoftwareLicense
} from '../types';
import { formatCompactTRY, formatTRY } from '../api';
import { AssetStatusBadge } from '../components/Badge';

type FeedTab = 'pending' | 'alerts' | 'maintenance' | 'logs';

export function Dashboard({
  data,
  selectedBranch,
  employeeCount = 0,
  assets = [],
  assignments = [],
  requests = [],
  shipments = [],
  licenses = [],
  isAdmin = false,
  onNavigate,
  onOpenAsset,
  onOpenQr,
  onOpenCmd
}: {
  data: DashboardData | null;
  selectedBranch: string;
  employeeCount?: number;
  assets?: Asset[];
  assignments?: Assignment[];
  requests?: AssetRequest[];
  shipments?: Shipment[];
  licenses?: SoftwareLicense[];
  isAdmin?: boolean;
  onNavigate: (tab: string) => void;
  onOpenAsset: (id: number) => void;
  onOpenQr?: () => void;
  onOpenCmd?: () => void;
}) {
  const [feedTab, setFeedTab] = useState<FeedTab>('pending');
  const [copiedQrCode, setCopiedQrCode] = useState(false);

  if (!data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-20 bg-white dark:bg-[#161C24] rounded-xl border border-zinc-200 dark:border-white/10" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-64 bg-white dark:bg-[#161C24] rounded-xl border border-zinc-200 dark:border-white/10" />
          <div className="h-64 bg-white dark:bg-[#161C24] rounded-xl border border-zinc-200 dark:border-white/10" />
        </div>
      </div>
    );
  }

  const {
    totals,
    inventoryStats,
    byDepartment,
    monthlySpend,
    expiringWarranties,
    lowStockItems,
    activeMaintenance,
    recentLogs
  } = data;

  const showSetupGuide = isAdmin && (totals.totalAssets === 0 || employeeCount === 0);
  const setupSteps = [
    {
      title: '1. Kurum & Şubeleri Tanımla',
      desc: 'Şubelerinizi, departmanlarınızı ve şirket logonuzu ekleyin.',
      done: true,
      tab: 'settings'
    },
    {
      title: '2. İlk Personeli Ekleyin',
      desc: 'Demirbaş zimmetleyeceğiniz çalışan kartlarını oluşturun.',
      done: employeeCount > 0,
      tab: 'employees'
    },
    {
      title: '3. İlk Demirbaşı Kaydedin',
      desc: 'Tek tek ekleyin veya CSV dosyasından toplu aktarın.',
      done: totals.totalAssets > 0,
      tab: 'assets'
    },
    {
      title: '4. İlk Zimmeti Oluşturun',
      desc: 'Varlığı personele atayın ve resmi PDF tutanak alın.',
      done: totals.assignedCount > 0,
      tab: 'assignments'
    }
  ];

  const maxDeptValue = Math.max(1, ...byDepartment.map((d) => Number(d.value) || 0));
  const totalAlertCount = expiringWarranties.length + lowStockItems.length;
  const pendingAssigns = assignments.filter((a) => a.status === 'active' && a.confirmation_status !== 'confirmed');
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const inTransitShipments = shipments.filter((s) => s.status === 'in_transit');
  const upcomingLicenses = licenses.filter((l) => {
    const days = Math.ceil((new Date(l.renewal_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return !Number.isNaN(days) && days <= 45;
  });
  const totalPendingCount = pendingAssigns.length + pendingRequests.length + inTransitShipments.length;
  const scopedAssets =
    selectedBranch === 'all' ? assets : assets.filter((a) => a.branch === selectedBranch);
  const recentAssets = scopedAssets.slice(0, 6);
  const retiredCount = Math.max(
    0,
    totals.totalAssets - totals.assignedCount - totals.availableCount - totals.maintenanceCount
  );
  const totalForBar = Math.max(1, totals.totalAssets);

  // Micro-analytics: Category breakdown, Branch breakdown & Envanter Sağlık Skoru
  const categoryMap = new Map<string, { count: number; value: number }>();
  for (const a of scopedAssets) {
    const cur = categoryMap.get(a.category) || { count: 0, value: 0 };
    cur.count += 1;
    cur.value += Number(a.purchase_price) || 0;
    categoryMap.set(a.category, cur);
  }
  const byCategory = Array.from(categoryMap.entries())
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const maxCatValue = Math.max(1, ...byCategory.map((c) => c.value));

  const branchMap = new Map<string, { count: number; value: number }>();
  for (const a of assets) {
    const cur = branchMap.get(a.branch) || { count: 0, value: 0 };
    cur.count += 1;
    cur.value += Number(a.purchase_price) || 0;
    branchMap.set(a.branch, cur);
  }
  const byBranch = Array.from(branchMap.entries())
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => b.value - a.value);

  const healthPenalty =
    Math.min(20, inventoryStats.lowStockCount * 4) +
    Math.min(15, expiringWarranties.length * 3) +
    Math.min(15, totals.maintenanceCount * 3);
  const healthScore = Math.max(45, Math.min(99, 100 - healthPenalty));
  const todayLabel = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long'
  }).format(new Date());

  const totalDepreciation = Math.max(0, totals.totalPurchaseValue - totals.totalBookValue);
  const depreciationRatio =
    totals.totalPurchaseValue > 0
      ? Math.min(100, Math.round((totalDepreciation / totals.totalPurchaseValue) * 100))
      : 0;
  const estimatedMonthlyDep = Math.round(totals.totalPurchaseValue / 60);

  const assigneeMap = new Map<string, { name: string; dept: string; count: number }>();
  for (const asg of assignments) {
    if (asg.status !== 'active') continue;
    const key = asg.employee_name || 'Personel';
    const cur = assigneeMap.get(key) || {
      name: key,
      dept: asg.asset_name || 'Aktif Zimmet',
      count: 0
    };
    cur.count += 1;
    assigneeMap.set(key, cur);
  }
  const topAssignees = Array.from(assigneeMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const featuredAsset = recentAssets[0];
  const featuredPublicUrl = featuredAsset
    ? `${window.location.origin}/varlik/${encodeURIComponent(featuredAsset.code)}`
    : '';

  function handleQuickCsvExport() {
    const header = ['Kod', 'Demirbaş', 'Marka', 'Kategori', 'Şube', 'Durum', 'Zimmetli', 'Alım Bedeli'];
    const rows = scopedAssets.map((a) => [
      a.code,
      `"${(a.name || '').replace(/"/g, '""')}"`,
      `"${(a.brand || '').replace(/"/g, '""')}"`,
      `"${(a.category || '').replace(/"/g, '""')}"`,
      `"${(a.branch || '').replace(/"/g, '""')}"`,
      a.status,
      `"${(a.assigned_employee_name || a.location || '').replace(/"/g, '""')}"`,
      a.purchase_price
    ]);
    const csv = '\uFEFF' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `varlikpro-envanter-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleCopyPublicQr() {
    if (!featuredPublicUrl) return;
    navigator.clipboard?.writeText(featuredPublicUrl).catch(() => {});
    setCopiedQrCode(true);
    setTimeout(() => setCopiedQrCode(false), 2000);
  }

  return (
    <div className="space-y-4">
      {/* QUICK ACTIONS COMMAND STRIP */}
      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white">
              Envanter Komuta Merkezi
            </h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#059669]/15 text-[#059669] dark:text-[#34D399]">
              {selectedBranch === 'all' ? 'Tüm Şubeler' : selectedBranch}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400">
              {todayLabel}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Tek tıkla demirbaş kaydı, zimmet ataması, QR okutma veya fiziksel sayım başlatın.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCmd && (
            <button
              type="button"
              onClick={onOpenCmd}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>Hızlı Ara</span>
              <kbd className="text-[10px] font-mono px-1 rounded bg-white dark:bg-black/30 text-zinc-400">
                Ctrl K
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('assets')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Demirbaşlar
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assignments')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
            Zimmet Ver
          </button>
          <button
            type="button"
            onClick={() => onNavigate('audits')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
            Sayım Başlat
          </button>
          {onOpenQr && (
            <button
              type="button"
              onClick={onOpenQr}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              QR Tara
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            VUK Raporu
          </button>
          <button
            type="button"
            onClick={handleQuickCsvExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
            CSV İndir
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            Yazdır
          </button>
        </div>
      </div>

      {/* LIVE SYSTEM PULSE STRIP */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 font-medium">
          <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
          Canlı Sistem Nabzı:
        </span>
        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="px-2.5 py-1 rounded-full bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 hover:border-[#059669]/60 text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
        >
          %{totals.utilizationRate} Aktif Zimmet Kullanımı
        </button>
        {totals.maintenanceCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('maintenance')}
            className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-semibold transition cursor-pointer"
          >
            {totals.maintenanceCount} Cihaz Serviste
          </button>
        )}
        {inventoryStats.lowStockCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 font-semibold transition cursor-pointer"
          >
            {inventoryStats.lowStockCount} Kritik Sarf Stok
          </button>
        )}
        {inTransitShipments.length > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('shipments')}
            className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] font-semibold transition cursor-pointer"
          >
            {inTransitShipments.length} Kargo Yolda
          </button>
        )}
      </div>

      {showSetupGuide && (
        <div className="bg-[#ECFDF5] dark:bg-[#161C24] rounded-2xl border border-emerald-200 dark:border-[#059669]/30 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                Hızlı Başlangıç Rehberi
              </div>
              <h3 className="text-base font-bold text-zinc-950 dark:text-white mt-0.5">
                Kurumunuzu birkaç dakikada canlıya hazırlayın
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#059669] bg-emerald-100 dark:bg-[#059669]/20 dark:text-[#34D399] px-3 py-1 rounded-full self-start sm:self-auto">
              {setupSteps.filter((s) => s.done).length} / {setupSteps.length} tamamlandı
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {setupSteps.map((st) => (
              <button
                key={st.tab}
                onClick={() => onNavigate(st.tab)}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  st.done
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-white dark:bg-white/[0.04] border-zinc-200 dark:border-white/10 hover:border-[#059669]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-950 dark:text-white">{st.title}</span>
                  {st.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  {st.desc}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ROW 1: 6 COMPACT KPI CARDS (Exact Match to Kolekto Hero Showcase) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          {
            label: 'Net Defter Değeri',
            val: formatTRY(totals.totalBookValue),
            sub: `${totals.totalAssets} Varlık`,
            tab: 'reports'
          },
          {
            label: 'Brüt Alım Bedeli',
            val: formatCompactTRY(totals.totalPurchaseValue),
            sub: selectedBranch === 'all' ? 'Tüm Şubeler' : selectedBranch,
            tab: 'assets'
          },
          {
            label: 'Zimmetli Varlık',
            val: `${totals.assignedCount} Adet`,
            sub: `%${totals.utilizationRate} kullanım`,
            tab: 'assignments'
          },
          {
            label: 'Depoda Hazır',
            val: `${totals.availableCount} Adet`,
            sub: 'Teslime hazır',
            tab: 'assets'
          },
          {
            label: 'Aktif Servis',
            val: `${totals.maintenanceCount} Cihaz`,
            sub: formatTRY(totals.totalMaintenanceCost),
            tab: 'maintenance'
          },
          {
            label: 'Kritik Stok',
            val: `${inventoryStats.lowStockCount} Kalem`,
            sub: `${expiringWarranties.length} garanti uyarısı`,
            tab: 'inventory'
          }
        ].map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => onNavigate(k.tab)}
            className="text-left p-3.5 rounded-xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 hover:border-[#059669]/60 transition cursor-pointer"
          >
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{k.label}</div>
            <div className="font-display text-lg font-bold text-zinc-950 dark:text-white mt-1 tabular-nums truncate">
              {k.val}
            </div>
            <div className="text-[10px] text-[#059669] dark:text-[#34D399] font-medium mt-0.5 truncate">
              {k.sub}
            </div>
          </button>
        ))}
      </div>

      {/* ROW 2: 2 SIDE-BY-SIDE CHARTS (BarChart + Trend AreaChart in #059669) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Aylık Varlık Yatırımı</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Dönemsel demirbaş alım tutarları</p>
            </div>
            <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-white/10 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
              TRY
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySpend} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(161,161,170,0.16)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#A1A1AA' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#A1A1AA' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}B`}
                  width={40}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(207,40,111,0.08)' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontSize: '12px',
                    backgroundColor: '#0F1419',
                    color: '#FAFAFA'
                  }}
                  formatter={(v: unknown) => [formatTRY(Number(v) || 0), 'Demirbaş Alımı']}
                />
                <Bar dataKey="demirbas" fill="#059669" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Yatırım & Bakım Trendi</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Alım ve servis gider karşılaştırması</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-[#059669]" /> Alım
              </span>
              <span className="flex items-center gap-1 text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> Bakım
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySpend} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="kolektoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(161,161,170,0.16)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#A1A1AA' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#A1A1AA' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}B`}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontSize: '12px',
                    backgroundColor: '#0F1419',
                    color: '#FAFAFA'
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatTRY(Number(value) || 0),
                    name === 'demirbas' ? 'Demirbaş Alımı' : 'Bakım & Servis'
                  ]}
                />
                <Area type="monotone" dataKey="demirbas" stroke="#059669" strokeWidth={2.2} fill="url(#kolektoGrad)" />
                <Area type="monotone" dataKey="bakim" stroke="#34D399" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ROW 3: 2 SIDE-BY-SIDE PANELS (Department Breakdown + Actionable Live Feed) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left: Departman Zimmet Dağılımı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Departman Zimmet Dağılımı</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Birimlere göre aktif varlık değeri</p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Rapor →
            </button>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {byDepartment.slice(0, 6).map((dept) => {
              const pct = Math.min(100, Math.round(((Number(dept.value) || 0) / maxDeptValue) * 100));
              return (
                <div key={dept.department} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {dept.department}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {dept.count} varlık
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.08] overflow-hidden">
                      <div className="h-full rounded-full bg-[#059669]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="font-bold text-zinc-950 dark:text-zinc-100 tabular-nums shrink-0 w-24 text-right">
                    {formatTRY(Number(dept.value) || 0)}
                  </div>
                </div>
              );
            })}
            {byDepartment.length === 0 && (
              <div className="p-6 text-center text-xs text-zinc-400">Departman zimmet kaydı yok.</div>
            )}
          </div>
        </div>

        {/* Right: Tabbed Pending / Alerts / Service / Logs */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden">
          <div className="px-4 pt-3 border-b border-zinc-200/80 dark:border-white/10 flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'pending', label: `Bekleyen (${totalPendingCount})`, icon: ClipboardCheck },
              { id: 'alerts', label: `Uyarılar (${totalAlertCount})`, icon: AlertTriangle },
              { id: 'maintenance', label: `Servis (${activeMaintenance.length})`, icon: Wrench },
              { id: 'logs', label: 'Hareketler', icon: Landmark }
            ].map((t) => {
              const Icon = t.icon;
              const active = feedTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeedTab(t.id as FeedTab)}
                  className={`px-3 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'border-[#059669] text-[#059669] dark:text-[#34D399]'
                      : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-3">
            {feedTab === 'pending' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('assignments')}
                    className="p-2.5 rounded-xl bg-white/[0.04] border border-zinc-200 dark:border-white/10 text-left hover:border-[#059669] transition cursor-pointer"
                  >
                    <div className="text-[10px] font-semibold text-amber-500">Zimmet Onayı</div>
                    <div className="text-lg font-extrabold text-zinc-950 dark:text-white tabular-nums">
                      {pendingAssigns.length}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('requests')}
                    className="p-2.5 rounded-xl bg-white/[0.04] border border-zinc-200 dark:border-white/10 text-left hover:border-[#059669] transition cursor-pointer"
                  >
                    <div className="text-[10px] font-semibold text-[#34D399]">Personel Talebi</div>
                    <div className="text-lg font-extrabold text-zinc-950 dark:text-white tabular-nums">
                      {pendingRequests.length}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('shipments')}
                    className="p-2.5 rounded-xl bg-white/[0.04] border border-zinc-200 dark:border-white/10 text-left hover:border-[#059669] transition cursor-pointer"
                  >
                    <div className="text-[10px] font-semibold text-emerald-400">Yolda Kargo</div>
                    <div className="text-lg font-extrabold text-zinc-950 dark:text-white tabular-nums">
                      {inTransitShipments.length}
                    </div>
                  </button>
                </div>

                {pendingRequests.slice(0, 2).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onNavigate('requests')}
                    className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {r.title}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {r.requester_name} · {r.department}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#059669]/20 text-[#34D399] shrink-0">
                      İncele →
                    </span>
                  </button>
                ))}

                {upcomingLicenses.slice(0, 2).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onNavigate('licenses')}
                    className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {l.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {l.vendor} · Yenileme: {l.renewal_date}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 tabular-nums shrink-0">
                      {formatTRY(l.annual_cost)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {feedTab === 'alerts' && (
              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  Garanti & Kritik Stok Uyarıları
                </div>
                {expiringWarranties.slice(0, 3).map((w) => (
                  <button
                    key={w.id}
                    onClick={() => onOpenAsset(w.id)}
                    className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {w.code} · {w.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {w.branch} · {w.warranty_end}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 shrink-0">
                      {w.daysLeft < 0 ? 'Doldu' : `${w.daysLeft}g`}
                    </span>
                  </button>
                ))}
                {lowStockItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Boxes className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-rose-400 shrink-0">
                      {item.quantity} / {item.min_quantity}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {feedTab === 'maintenance' && (
              <div className="space-y-2">
                {activeMaintenance.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onOpenAsset(m.asset_id)}
                    className="w-full text-left p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                        {m.asset_code} · {m.asset_name}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{m.vendor}</div>
                    </div>
                    <span className="text-xs font-bold text-amber-400 tabular-nums shrink-0">
                      {formatTRY(m.cost)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {feedTab === 'logs' && (
              <div className="space-y-2">
                {recentLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                      <span className="font-bold text-[#34D399]">{log.entity_name}</span>
                      <span>{log.created_at}</span>
                    </div>
                    <div className="text-xs text-zinc-800 dark:text-zinc-200 mt-0.5">{log.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ROW 4: ASSET STATUS DISTRIBUTION + RECENT ASSETS QUICK TABLE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Varlık Durum Özeti</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Toplam {totals.totalAssets} demirbaşın dağılımı
              </p>
            </div>
            <Package className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
          </div>

          <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden flex">
            <div
              className="h-full bg-[#059669]"
              style={{ width: `${(totals.assignedCount / totalForBar) * 100}%` }}
              title={`Zimmetli: ${totals.assignedCount}`}
            />
            <div
              className="h-full bg-[#34D399]"
              style={{ width: `${(totals.availableCount / totalForBar) * 100}%` }}
              title={`Depoda: ${totals.availableCount}`}
            />
            <div
              className="h-full bg-amber-500"
              style={{ width: `${(totals.maintenanceCount / totalForBar) * 100}%` }}
              title={`Serviste: ${totals.maintenanceCount}`}
            />
            <div
              className="h-full bg-zinc-500"
              style={{ width: `${(retiredCount / totalForBar) * 100}%` }}
              title={`Hurda/Arşiv: ${retiredCount}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Zimmetli', count: totals.assignedCount, dot: 'bg-[#059669]', tab: 'assignments' },
              { label: 'Depoda Hazır', count: totals.availableCount, dot: 'bg-[#34D399]', tab: 'assets' },
              { label: 'Serviste', count: totals.maintenanceCount, dot: 'bg-amber-500', tab: 'maintenance' },
              { label: 'Hurda / Arşiv', count: retiredCount, dot: 'bg-zinc-500', tab: 'assets' }
            ].map((st) => (
              <button
                key={st.label}
                type="button"
                onClick={() => onNavigate(st.tab)}
                className="p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 hover:border-[#059669]/60 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                  <span>{st.label}</span>
                </div>
                <div className="text-base font-bold text-zinc-950 dark:text-white mt-0.5 tabular-nums">
                  {st.count}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                Son Demirbaşlar & Hızlı Erişim
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Detay, QR etiketi ve zimmet geçmişi için herhangi bir satıra tıklayın
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assets')}
              className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Tümünü Gör →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-zinc-50 dark:bg-white/[0.03] border-b border-zinc-200/80 dark:border-white/10 text-[11px] text-zinc-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Kod</th>
                  <th className="px-4 py-2.5 font-semibold">Demirbaş</th>
                  <th className="px-4 py-2.5 font-semibold hidden sm:table-cell">Konum / Zimmet</th>
                  <th className="px-4 py-2.5 font-semibold">Durum</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Değer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                {recentAssets.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => onOpenAsset(a.id)}
                    className="hover:bg-zinc-50 dark:hover:bg-white/[0.04] transition cursor-pointer"
                  >
                    <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-[#059669] dark:text-[#34D399] whitespace-nowrap">
                      {a.code}
                    </td>
                    <td className="px-4 py-2.5 min-w-[160px]">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-[220px]">
                        {a.name}
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate">
                        {a.brand} · {a.category}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 hidden sm:table-cell text-zinc-600 dark:text-zinc-300 truncate max-w-[160px]">
                      {a.assigned_employee_name || a.location}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <AssetStatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                      {formatTRY(a.purchase_price)}
                    </td>
                  </tr>
                ))}
                {recentAssets.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-zinc-400">
                      Seçili şubede demirbaş kaydı bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ROW 5: HEALTH SCORE + CATEGORY BREAKDOWN + WARRANTY/LICENSE & SHIPMENT RADAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* 1. Envanter Sağlık Skoru & Şube Özeti */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                Envanter Sağlık Skoru
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Stok, garanti ve bakım yoğunluğuna göre anlık puan
              </p>
            </div>
            <span
              className={`text-lg font-display font-extrabold tabular-nums px-2.5 py-1 rounded-xl ${
                healthScore >= 80
                  ? 'bg-[#059669]/15 text-[#059669] dark:text-[#34D399]'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              %{healthScore}
            </span>
          </div>

          <div className="h-2 rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                healthScore >= 80 ? 'bg-[#059669]' : 'bg-amber-500'
              }`}
              style={{ width: `${healthScore}%` }}
            />
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              Şube Varlık Dağılımı
            </div>
            {byBranch.slice(0, 4).map((b) => (
              <button
                key={b.name}
                type="button"
                onClick={() => onNavigate('assets')}
                className="w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">{b.name}</span>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                  {b.count} adet · {formatCompactTRY(b.value)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Kategori Bazlı Yatırım Dağılımı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                Kategori Dağılımı
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Gruplara göre brüt varlık tutarı
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assets')}
              className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Filtrele →
            </button>
          </div>
          <div className="space-y-3">
            {byCategory.map((cat) => {
              const pct = Math.min(100, Math.round((cat.value / maxCatValue) * 100));
              return (
                <div key={cat.name} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                      {cat.name}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                      {cat.count} adet · {formatCompactTRY(cat.value)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full rounded-full bg-[#059669]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Garanti, Lisans & Kargo Radarı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-amber-500" />
                Garanti, Lisans & Kargo
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Yaklaşan yenilemeler ve aktif sevkiyatlar
              </p>
            </div>
            <Activity className="w-4 h-4 text-zinc-400" />
          </div>

          <div className="space-y-2">
            {inTransitShipments.slice(0, 2).map((s) => (
              <button
                key={`ship-${s.id}`}
                type="button"
                onClick={() => onNavigate('shipments')}
                className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Truck className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {s.asset_name}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {s.carrier} · {s.recipient_name}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#059669]/15 text-[#059669] dark:text-[#34D399] shrink-0">
                  Yolda
                </span>
              </button>
            ))}

            {upcomingLicenses.slice(0, 2).map((l) => (
              <button
                key={`lic-${l.id}`}
                type="button"
                onClick={() => onNavigate('licenses')}
                className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <KeyRound className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {l.name}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {l.vendor} · Yenileme: {l.renewal_date}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                  Lisans
                </span>
              </button>
            ))}

            {expiringWarranties.slice(0, 2).map((w) => (
              <button
                key={`war-${w.id}`}
                type="button"
                onClick={() => onOpenAsset(w.id)}
                className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {w.name}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {w.code} · Bitiş: {w.warranty_end}
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500 shrink-0">
                  Garanti
                </span>
              </button>
            ))}

            {inTransitShipments.length === 0 &&
              upcomingLicenses.length === 0 &&
              expiringWarranties.length === 0 && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-[#059669] dark:text-[#34D399] font-medium text-center">
                  Yaklaşan garanti, lisans veya bekleyen kargo bulunmuyor.
                </div>
              )}
          </div>
        </div>
      </div>

      {/* ROW 6: VUK DEPRECIATION PREVIEW + TOP ASSIGNEES + PUBLIC QR VERIFICATION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* 1. VUK Amortisman Özeti */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                VUK Amortisman Özeti
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Birikmiş değer düşümü ve aylık gider tahmini
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Tablo →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10">
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Birikmiş Amortisman</div>
              <div className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5 tabular-nums">
                {formatCompactTRY(totalDepreciation)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10">
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Aylık Tahmini Gider</div>
              <div className="text-sm font-bold text-[#059669] dark:text-[#34D399] mt-0.5 tabular-nums">
                {formatTRY(estimatedMonthlyDep)}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>İtfa Oranı</span>
              <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                %{depreciationRatio}
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#059669]" style={{ width: `${depreciationRatio}%` }} />
            </div>
          </div>
        </div>

        {/* 2. En Çok Zimmet Tutan Personel */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                Personel Zimmet Dağılımı
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                En fazla aktif zimmeti bulunan çalışanlar
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Ekip →
            </button>
          </div>

          <div className="space-y-2">
            {topAssignees.map((emp) => (
              <button
                key={emp.name}
                type="button"
                onClick={() => onNavigate('assignments')}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 text-left transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {emp.name}
                  </div>
                  <div className="text-[10px] text-zinc-500 truncate">{emp.dept}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#059669]/15 text-[#059669] dark:text-[#34D399] tabular-nums shrink-0">
                  {emp.count} Zimmet
                </span>
              </button>
            ))}
            {topAssignees.length === 0 && (
              <div className="p-4 text-center text-xs text-zinc-400">Aktif personel zimmeti yok.</div>
            )}
          </div>
        </div>

        {/* 3. Halka Açık QR Doğrulama Kartı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                QR Doğrulama Kartı
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Telefon kamerasıyla okutulan canlı varlık sayfası
              </p>
            </div>
          </div>

          {featuredAsset ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#059669] dark:text-[#34D399]">
                    {featuredAsset.code}
                  </span>
                  <AssetStatusBadge status={featuredAsset.status} />
                </div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {featuredAsset.name}
                </div>
                <div className="text-[10px] font-mono text-zinc-500 truncate">
                  {featuredPublicUrl}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyPublicQr}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
                >
                  {copiedQrCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#059669]" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Linki Kopyala</span>
                    </>
                  )}
                </button>
                <a
                  href={`/varlik/${encodeURIComponent(featuredAsset.code)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Kartı Aç</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="p-4 text-center text-xs text-zinc-400">
              QR doğrulama için önce bir demirbaş ekleyin.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
