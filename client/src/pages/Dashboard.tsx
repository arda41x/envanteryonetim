import { useState } from 'react';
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type {
  AssetRequest,
  Assignment,
  DashboardData,
  Shipment,
  SoftwareLicense
} from '../types';
import { formatCompactTRY, formatTRY } from '../api';

type FeedTab = 'pending' | 'alerts' | 'maintenance' | 'logs';

export function Dashboard({
  data,
  selectedBranch,
  employeeCount = 0,
  assignments = [],
  requests = [],
  shipments = [],
  licenses = [],
  isAdmin = false,
  onNavigate,
  onOpenAsset
}: {
  data: DashboardData | null;
  selectedBranch: string;
  employeeCount?: number;
  assignments?: Assignment[];
  requests?: AssetRequest[];
  shipments?: Shipment[];
  licenses?: SoftwareLicense[];
  isAdmin?: boolean;
  onNavigate: (tab: string) => void;
  onOpenAsset: (id: number) => void;
}) {
  const [feedTab, setFeedTab] = useState<FeedTab>('pending');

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

  return (
    <div className="space-y-4">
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
    </div>
  );
}
