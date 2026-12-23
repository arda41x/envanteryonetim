import { useState } from 'react';
import { useAccentTheme } from '../components/AccentPicker';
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
  const [tableSearch, setTableSearch] = useState('');
  const { current: accentTheme } = useAccentTheme();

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

  if (!isAdmin) {
    const pendingReqs = requests.filter((r) => r.status === 'pending');
    return (
      <div className="space-y-5">
        {/* Sade Personel Başlığı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
              Personel Çalışma Alanı
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Zimmetlerinizi inceleyin, yeni talep oluşturun veya arıza bildirimi açın.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Talep Aç
            </button>
            <button
              type="button"
              onClick={() => onNavigate('maintenance')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-500/25 transition cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              Arıza Bildir
            </button>
            {onOpenQr && (
              <button
                type="button"
                onClick={onOpenQr}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                QR Tara
              </button>
            )}
          </div>
        </div>

        {/* 4 Sade Operasyon Kartı (₺ yok) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Toplam Demirbaş', val: `${totals.totalAssets ?? 0} Adet`, sub: 'Görüntüle →', tab: 'assets', icon: Package, badgeCls: 'bg-emerald-500/15 text-[#059669] dark:text-[#34D399]' },
            { label: 'Zimmetlerim', val: `${assignments.filter((a) => a.status === 'active').length} Adet`, sub: 'Zimmetlerim →', tab: 'assignments', icon: UserCheck, badgeCls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400' },
            { label: 'Bekleyen Taleplerim', val: `${pendingReqs.length} Adet`, sub: 'Taleplerim →', tab: 'requests', icon: ClipboardList, badgeCls: 'bg-blue-500/15 text-blue-600 dark:text-blue-400' },
            { label: 'Aktif Servis', val: `${totals.maintenanceCount ?? 0} Cihaz`, sub: 'Bakım & Arıza →', tab: 'maintenance', icon: Wrench, badgeCls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' }
          ].map((k) => {
            const KIcon = k.icon;
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => onNavigate(k.tab)}
                className="group text-left p-4 rounded-2xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 hover:border-[#059669]/60 transition flex flex-col justify-between gap-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
                    {k.label}
                  </span>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${k.badgeCls}`}>
                    <KIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="font-display text-xl font-bold text-zinc-950 dark:text-white tabular-nums">
                  {k.val}
                </div>
                <span className="text-[10px] font-semibold text-[#059669] dark:text-[#34D399]">
                  {k.sub}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2 Sade Özet Liste */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Bekleyen Taleplerim</h3>
              <button onClick={() => onNavigate('requests')} className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer">
                Tümü →
              </button>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
              {pendingReqs.slice(0, 5).map((r) => (
                <div key={r.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{r.title}</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{r.requester_name} · {r.department}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-300 shrink-0">
                    Bekliyor
                  </span>
                </div>
              ))}
              {pendingReqs.length === 0 && (
                <div className="p-8 text-center text-xs text-zinc-400">Bekleyen talep bulunmuyor.</div>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Aktif Servis Kayıtları</h3>
              <button onClick={() => onNavigate('maintenance')} className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer">
                Tümü →
              </button>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
              {activeMaintenance.slice(0, 5).map((m) => (
                <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{m.asset_name}</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{m.issue}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-300 shrink-0">
                    Serviste
                  </span>
                </div>
              ))}
              {activeMaintenance.length === 0 && (
                <div className="p-8 text-center text-xs text-zinc-400">Aktif servis kaydı bulunmuyor.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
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

  const filteredRecentAssets = tableSearch.trim()
    ? scopedAssets
        .filter((a) =>
          [a.code, a.name, a.brand, a.category, a.assigned_employee_name || a.location]
            .join(' ')
            .toLowerCase()
            .includes(tableSearch.trim().toLowerCase())
        )
        .slice(0, 6)
    : recentAssets;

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
        <div className="flex flex-wrap items-center gap-1.5">
          {onOpenCmd && (
            <button
              type="button"
              onClick={onOpenCmd}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>Ara</span>
              <kbd className="text-[10px] font-mono px-1 rounded bg-white dark:bg-black/30 text-zinc-400">
                ⌘K
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('assets')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white transition cursor-pointer"
          >
            {isAdmin ? <Plus className="w-3.5 h-3.5" /> : <Package className="w-3.5 h-3.5" />}
            Demirbaşlar
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assignments')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
            Zimmet
          </button>
          <button
            type="button"
            onClick={() => onNavigate('audits')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
            Sayım
          </button>
          {onOpenQr && (
            <button
              type="button"
              onClick={onOpenQr}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              QR
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
            Takvim
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                VUK
              </button>
              <button
                type="button"
                onClick={handleQuickCsvExport}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                CSV
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            Yazdır
          </button>
        </div>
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

      {/* ROW 1: KPI CARDS (6 Executive for Admin, 4 Operational without ₺ for Staff) */}
      <div className={`grid grid-cols-2 gap-3 ${isAdmin ? 'sm:grid-cols-3 xl:grid-cols-6' : 'lg:grid-cols-4'}`}>
        {(isAdmin
          ? [
              {
                label: 'Net Defter Değeri',
                val: formatTRY(totals.totalBookValue ?? 0),
                sub: `${totals.totalAssets ?? 0} Varlık`,
                tab: 'reports',
                icon: Landmark,
                badgeCls: 'bg-emerald-500/15 text-[#059669] dark:text-[#34D399]',
                barCls: 'bg-[#059669]',
                pct: totals.totalPurchaseValue > 0 ? Math.min(100, Math.round((totals.totalBookValue / totals.totalPurchaseValue) * 100)) : 0
              },
              {
                label: 'Brüt Alım Bedeli',
                val: formatCompactTRY(totals.totalPurchaseValue ?? 0),
                sub: selectedBranch === 'all' ? 'Tüm Şubeler' : selectedBranch,
                tab: 'assets',
                icon: FileSpreadsheet,
                badgeCls: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
                barCls: 'bg-blue-500',
                pct: totals.totalAssets > 0 ? 100 : 0
              },
              {
                label: 'Zimmetli Varlık',
                val: `${totals.assignedCount ?? 0} Adet`,
                sub: `%${totals.utilizationRate ?? 0} kullanım`,
                tab: 'assignments',
                icon: UserCheck,
                badgeCls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
                barCls: 'bg-cyan-500',
                pct: totals.utilizationRate ?? 0
              },
              {
                label: 'Depoda Hazır',
                val: `${totals.availableCount ?? 0} Adet`,
                sub: 'Teslime hazır',
                tab: 'assets',
                icon: Package,
                badgeCls: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
                barCls: 'bg-teal-500',
                pct: totals.totalAssets > 0 ? Math.round((totals.availableCount / totals.totalAssets) * 100) : 0
              },
              {
                label: 'Aktif Servis',
                val: `${totals.maintenanceCount ?? 0} Cihaz`,
                sub: formatTRY(totals.totalMaintenanceCost ?? 0),
                tab: 'maintenance',
                icon: Wrench,
                badgeCls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                barCls: 'bg-amber-500',
                pct: totals.totalAssets > 0 ? Math.round((totals.maintenanceCount / totals.totalAssets) * 100) : 0
              },
              {
                label: 'Kritik Stok',
                val: `${inventoryStats.lowStockCount ?? 0} Kalem`,
                sub: `${expiringWarranties.length} garanti uyarısı`,
                tab: 'inventory',
                icon: AlertTriangle,
                badgeCls: (inventoryStats.lowStockCount ?? 0) > 0 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' : 'bg-zinc-500/15 text-zinc-500 dark:text-zinc-400',
                barCls: (inventoryStats.lowStockCount ?? 0) > 0 ? 'bg-rose-500' : 'bg-zinc-400',
                pct: (inventoryStats.lowStockCount ?? 0) > 0 ? 100 : 0
              }
            ]
          : [
              {
                label: 'Toplam Demirbaş',
                val: `${totals.totalAssets ?? 0} Adet`,
                sub: selectedBranch === 'all' ? 'Tüm Şubeler' : selectedBranch,
                tab: 'assets',
                icon: Package,
                badgeCls: 'bg-emerald-500/15 text-[#059669] dark:text-[#34D399]',
                barCls: 'bg-[#059669]',
                pct: totals.totalAssets > 0 ? 100 : 0
              },
              {
                label: 'Zimmetli Varlık',
                val: `${totals.assignedCount ?? 0} Adet`,
                sub: `%${totals.utilizationRate ?? 0} kullanım`,
                tab: 'assignments',
                icon: UserCheck,
                badgeCls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
                barCls: 'bg-cyan-500',
                pct: totals.utilizationRate ?? 0
              },
              {
                label: 'Depoda Hazır',
                val: `${totals.availableCount ?? 0} Adet`,
                sub: 'Teslime hazır',
                tab: 'assets',
                icon: Package,
                badgeCls: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
                barCls: 'bg-teal-500',
                pct: totals.totalAssets > 0 ? Math.round((totals.availableCount / totals.totalAssets) * 100) : 0
              },
              {
                label: 'Aktif Servis',
                val: `${totals.maintenanceCount ?? 0} Cihaz`,
                sub: 'Bakım & onarım',
                tab: 'maintenance',
                icon: Wrench,
                badgeCls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                barCls: 'bg-amber-500',
                pct: totals.totalAssets > 0 ? Math.round((totals.maintenanceCount / totals.totalAssets) * 100) : 0
              }
            ]
        ).map((k) => {
          const KIcon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => onNavigate(k.tab)}
              className="group text-left p-4 rounded-2xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 hover:border-[#059669]/60 hover:-translate-y-1 hover:shadow-lg transition-all duration-200 flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
                  {k.label}
                </span>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-200 ${k.badgeCls}`}>
                  <KIcon className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <div className="font-display text-xl font-bold text-zinc-950 dark:text-white tabular-nums truncate">
                  {k.val}
                </div>
                <div className="flex items-center justify-between gap-1 mt-1">
                  <span className="text-[10px] text-[#059669] dark:text-[#34D399] font-medium truncate">
                    {k.sub}
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
                </div>
              </div>
              <div className="h-1 w-full rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
                <div className={`h-full rounded-full transition-all ${k.barCls}`} style={{ width: `${k.pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* ROW 2: 2 SIDE-BY-SIDE CHARTS (Admin / Patron only — hidden from Staff) */}
      {isAdmin && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 hover:border-[#059669]/40 transition p-5">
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
                <Bar dataKey="demirbas" fill={accentTheme.primary} radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 hover:border-[#059669]/40 transition p-5">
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
                    <stop offset="5%" stopColor={accentTheme.primary} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={accentTheme.primary} stopOpacity={0} />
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
                <Area type="monotone" dataKey="demirbas" stroke={accentTheme.primary} strokeWidth={2.2} fill="url(#kolektoGrad)" />
                <Area type="monotone" dataKey="bakim" stroke={accentTheme.light} strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {/* ROW 3: 2 SIDE-BY-SIDE PANELS (Department Breakdown + Actionable Live Feed) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Left: Departman Zimmet Dağılımı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden flex flex-col h-full">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Departman Zimmet Dağılımı</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Birimlere göre aktif varlık değeri</p>
            </div>
            {isAdmin && (
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Rapor →
            </button>
            )}
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-white/[0.06] flex-1 flex flex-col">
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
                  {isAdmin && (
                  <div className="font-bold text-zinc-950 dark:text-zinc-100 tabular-nums shrink-0 w-24 text-right">
                    {formatTRY(Number(dept.value) || 0)}
                  </div>
                  )}
                </div>
              );
            })}
            {byDepartment.length === 0 && (
              <div className="flex-1 flex items-center justify-center p-8 text-center text-xs text-zinc-400">
                Departman zimmet kaydı yok.
              </div>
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

      {/* ROW 4: RECENT ASSETS (INLINE SEARCH) + PERSONEL ZIMMET DAGILIMI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                Demirbaşlar & Hızlı Arama
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Detay, QR etiketi ve zimmet geçmişi için herhangi bir satıra tıklayın
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Kod, ad veya zimmet ara..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-[#0F1419] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white focus:outline-none focus:border-[#059669] w-44 sm:w-52"
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assets')}
                className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline whitespace-nowrap cursor-pointer"
              >
                Tümü →
              </button>
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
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
                {filteredRecentAssets.map((a) => (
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
                {filteredRecentAssets.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-zinc-400">
                      Aramanızla eşleşen demirbaş bulunamadı.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Personel Zimmet Dağılımı */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3.5 h-full">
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
      </div>

      {/* ROW 5: HEALTH SCORE + CATEGORY BREAKDOWN + WARRANTY/LICENSE & SHIPMENT RADAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* 1. Envanter Sağlık Skoru & Şube Özeti */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-4 h-full">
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
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3.5 h-full">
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
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-5 space-y-3 h-full">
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
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="w-full py-2 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-[#ECFDF5] dark:hover:bg-[#059669]/20 border border-zinc-200/80 dark:border-white/10 text-xs font-semibold text-[#059669] dark:text-[#34D399] transition cursor-pointer"
          >
            Operasyon Takviminde Gör →
          </button>
        </div>
      </div>
    </div>
  );
}
