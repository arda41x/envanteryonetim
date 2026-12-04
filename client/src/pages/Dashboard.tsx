import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Landmark,
  ShieldAlert,
  Wrench
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { DashboardData } from '../types';
import { formatCompactTRY, formatTRY } from '../api';

const PIE_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#71717A'];

export function Dashboard({
  data,
  selectedBranch,
  employeeCount = 0,
  isAdmin = false,
  onNavigate,
  onOpenAsset
}: {
  data: DashboardData | null;
  selectedBranch: string;
  employeeCount?: number;
  isAdmin?: boolean;
  onNavigate: (tab: string) => void;
  onOpenAsset: (id: number) => void;
}) {
  if (!data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 h-80 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800" />
          <div className="h-80 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800" />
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

  const statusData = [
    { name: 'Zimmetli', value: totals.assignedCount },
    { name: 'Depoda', value: totals.availableCount },
    { name: 'Serviste', value: totals.maintenanceCount },
    { name: 'Hurda', value: totals.retiredCount }
  ].filter((d) => d.value > 0);

  const showSetupGuide =
    isAdmin && (totals.totalAssets === 0 || employeeCount === 0);

  const setupSteps = [
    {
      title: '1. Kurum, Şube & Kategorileri Tanımla',
      desc: 'Kendi şubelerinizi, departmanlarınızı ve şirket logonuzu ekleyin.',
      done: true,
      tab: 'settings'
    },
    {
      title: '2. İlk Personelinizi Ekleyin',
      desc: 'Demirbaş zimmetleyeceğiniz çalışan kartlarını oluşturun.',
      done: employeeCount > 0,
      tab: 'employees'
    },
    {
      title: '3. İlk Demirbaşı Kaydedin',
      desc: 'Tek tek ekleyin veya Excel/CSV dosyasından toplu aktarın.',
      done: totals.totalAssets > 0,
      tab: 'assets'
    },
    {
      title: '4. İlk Zimmet Tutanağını Oluşturun',
      desc: 'Varlığı personele atayın ve resmi PDF teslim tutanağı alın.',
      done: totals.assignedCount > 0,
      tab: 'assignments'
    }
  ];

  return (
    <div className="space-y-6">
      {showSetupGuide && (
        <div className="bg-gradient-to-br from-blue-600/[0.08] via-white to-white dark:from-blue-600/[0.12] dark:via-[#0D0E12] dark:to-[#0D0E12] rounded-2xl border border-blue-500/25 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-500">
                Hızlı Başlangıç Rehberi
              </div>
              <h3 className="text-base font-bold text-zinc-950 dark:text-white mt-0.5">
                Kurumunuzu birkaç dakikada canlıya hazırlayın
              </h3>
            </div>
            <span className="text-xs font-semibold text-blue-500 bg-blue-500/10 px-3 py-1 rounded-full self-start sm:self-auto">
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
                    ? 'bg-emerald-500/[0.06] border-emerald-500/25'
                    : 'bg-white/80 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.08] hover:border-blue-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-950 dark:text-white">
                    {st.title}
                  </span>
                  {st.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-blue-500 shrink-0" />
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

      {/* Executive KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('reports')}
          className="bg-white dark:bg-[#0D0E12] rounded-2xl p-5 border border-zinc-200/90 dark:border-white/[0.08] hover:border-blue-500/40 hover:-translate-y-0.5 transition duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Net Aktif Defter Değeri
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Landmark className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 mt-2.5 tabular-nums tracking-tight">
            {formatTRY(totals.totalBookValue)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 tabular-nums">
            <span>Brüt: {formatCompactTRY(totals.totalPurchaseValue)}</span>
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              {totals.totalAssets} Varlık
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('assignments')}
          className="bg-white dark:bg-[#0D0E12] rounded-2xl p-5 border border-zinc-200/90 dark:border-white/[0.08] hover:border-emerald-500/40 hover:-translate-y-0.5 transition duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Zimmet Kullanım Oranı
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2.5">
            <span className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 tabular-nums tracking-tight">
              %{totals.utilizationRate}
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {totals.assignedCount} aktif zimmet
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
            <span>Depoda hazır: {totals.availableCount}</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">Zimmetler →</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('maintenance')}
          className="bg-white dark:bg-[#0D0E12] rounded-2xl p-5 border border-zinc-200/90 dark:border-white/[0.08] hover:border-amber-500/40 hover:-translate-y-0.5 transition duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Aktif Servis & Bakım
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2.5">
            <span className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 tabular-nums tracking-tight">
              {totals.maintenanceCount}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">cihaz serviste</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 tabular-nums">
            <span>Yıllık Bakım: {formatTRY(totals.totalMaintenanceCost)}</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">Takip →</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('inventory')}
          className="bg-white dark:bg-[#0D0E12] rounded-2xl p-5 border border-zinc-200/90 dark:border-white/[0.08] hover:border-rose-500/40 hover:-translate-y-0.5 transition duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Kritik Stok & Garanti
            </span>
            <div
              className={`p-2 rounded-xl ${
                inventoryStats.lowStockCount + expiringWarranties.length > 0
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2.5">
            <span className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 tabular-nums tracking-tight">
              {inventoryStats.lowStockCount}
            </span>
            <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
              kritik stok · {expiringWarranties.length} garanti uyarısı
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 tabular-nums">
            <span>Sarf Değeri: {formatTRY(inventoryStats.inventoryValue)}</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">Stoklar →</span>
          </div>
        </div>
      </div>

      {/* Main Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Investment Trend */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Aylık Varlık Yatırımı ve Bakım Harcaması
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {selectedBranch === 'all' ? 'Tüm lokasyonlar' : selectedBranch} · son 9 dönem (₺)
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium">
              <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Demirbaş Alımı
              </span>
              <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Bakım & Servis
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySpend} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="demirbasGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="bakimGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.15)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}B`}
                  width={42}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(113,113,122,0.2)',
                    fontSize: '12px',
                    backgroundColor: '#18181B',
                    color: '#FAFAFA'
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatTRY(Number(value) || 0),
                    name === 'demirbas' ? 'Demirbaş Alımı' : 'Bakım & Servis'
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="demirbas"
                  stroke="#2563EB"
                  strokeWidth={2.2}
                  fill="url(#demirbasGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="bakim"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  fill="url(#bakimGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Donut Chart */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Varlık Durum Dağılımı
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Aktif envanterin operasyonel statüsü
            </p>
          </div>

          <div className="relative h-48 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {statusData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: 'none',
                    fontSize: '12px',
                    backgroundColor: '#18181B',
                    color: '#FAFAFA'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {totals.totalAssets}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Toplam
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            {[
              ['Zimmetli', totals.assignedCount, 'bg-blue-600'],
              ['Depoda', totals.availableCount, 'bg-emerald-500'],
              ['Serviste', totals.maintenanceCount, 'bg-amber-500'],
              ['Hurda', totals.retiredCount, 'bg-zinc-500']
            ].map(([label, count, color]) => (
              <div key={String(label)} className="flex items-center justify-between px-2 py-1 rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
                <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
                  <span className={`w-2 h-2 rounded-full ${color}`} />
                  {label}
                </span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Operational Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Department Value Chart */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Departman Zimmet Değeri
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Aktif zimmet toplamları</p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Rapor →
            </button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byDepartment.slice(0, 6)}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={118}
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(113,113,122,0.08)' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: 'none',
                    fontSize: '12px',
                    backgroundColor: '#18181B',
                    color: '#FAFAFA'
                  }}
                  formatter={(v: unknown) => [formatTRY(Number(v) || 0), 'Zimmet Değeri']}
                />
                <Bar dataKey="value" fill="#2563EB" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Warranty Alerts */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Garanti Takibi (90 Gün)
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-zinc-400">
              {expiringWarranties.length} kayıt
            </span>
          </div>

          {expiringWarranties.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mb-2" />
              <p className="text-xs font-medium text-zinc-500">Yaklaşan garanti bitişi yok</p>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {expiringWarranties.slice(0, 4).map((w) => (
                <button
                  key={w.id}
                  onClick={() => onOpenAsset(w.id)}
                  className="w-full text-left p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-800 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
                        {w.code}
                      </span>
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {w.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      {w.branch} · Bitiş: {w.warranty_end}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 tabular-nums ${
                      w.daysLeft < 0
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {w.daysLeft < 0 ? 'Süresi Doldu' : `${w.daysLeft} gün`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Critical Stock Alerts */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Boxes className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Kritik Sarf Stokları
              </h3>
            </div>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Sipariş / Giriş →
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mb-2" />
              <p className="text-xs font-medium text-zinc-500">Tüm stoklar güvenli seviyede</p>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {lowStockItems.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {item.sku} · {item.branch}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                      {item.quantity} {item.unit}
                    </div>
                    <div className="text-[10px] text-rose-500">Min: {item.min_quantity}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Split: Active Service + Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Servisteki Cihazlar
            </h3>
            <button
              onClick={() => onNavigate('maintenance')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Tümü →
            </button>
          </div>
          {activeMaintenance.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">Açık servis kaydı bulunmuyor.</p>
          ) : (
            <div className="space-y-2.5">
              {activeMaintenance.map((m) => (
                <button
                  key={m.id}
                  onClick={() => onOpenAsset(m.asset_id)}
                  className="w-full text-left p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-800 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      {m.asset_code}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 tabular-nums">
                      {formatTRY(m.cost)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                    {m.asset_name}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1 truncate">{m.vendor}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Son Sistem Hareketleri
            </h3>
            <button
              onClick={() => onNavigate('logs')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Denetim Kaydı <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {recentLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono text-[11px] font-semibold shrink-0">
                    {log.entity_name}
                  </span>
                  <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate">
                    {log.description}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-400 shrink-0 tabular-nums">
                  {log.actor} · {log.created_at}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
