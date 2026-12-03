import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Package,
  TrendingUp,
  Wrench
} from 'lucide-react';
import type { DashboardData } from '../types';
import { formatTRY } from '../api';

export function Dashboard({
  data,
  onNavigate
}: {
  data: DashboardData | null;
  onNavigate: (tab: string) => void;
}) {
  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-32 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
    );
  }

  const { totals, inventoryStats, byCategory, lowStockItems, recentLogs, activeMaintenance } = data;
  const maxCatCount = Math.max(...byCategory.map((c) => c.count), 1);

  return (
    <div className="space-y-6">
      {/* Mini onboarding explanation banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-slate-900 text-white rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-white/15 rounded-xl shrink-0">
            <Info className="w-5 h-5 text-indigo-100" />
          </div>
          <div>
            <h2 className="text-base font-semibold">
              Demirbaş ve Envanter Yönetimi Nedir?
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100/90 mt-1 max-w-3xl leading-relaxed">
              <strong>Demirbaşlar</strong> şirketin uzun ömürlü, seri numaralı eşyalarıdır (laptop,
              monitör, araç, koltuk) — kime <strong>zimmetli</strong> olduğu ve <strong>bakım</strong>{' '}
              durumu takip edilir. <strong>Envanter (Sarf Malzeme)</strong> ise tüketilen
              stoklardır (kağıt, toner, kablo) — azaldığında <strong>kritik stok uyarısı</strong> verir.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => onNavigate('assets')}
            className="px-3.5 py-2 rounded-xl bg-white text-slate-900 text-xs font-semibold hover:bg-indigo-50 transition cursor-pointer"
          >
            Demirbaşları Gör
          </button>
          <button
            onClick={() => onNavigate('assignments')}
            className="px-3.5 py-2 rounded-xl bg-white/15 text-white border border-white/20 text-xs font-semibold hover:bg-white/25 transition cursor-pointer"
          >
            Zimmet Ver
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Toplam Demirbaş</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{totals.totalAssets} Adet</div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            <span>Toplam Değer: </span>
            <span className="font-semibold text-slate-700">{formatTRY(totals.totalValue)}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Zimmetli / Müsait</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {totals.assignedCount}{' '}
            <span className="text-base font-medium text-slate-400">/ {totals.availableCount}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {totals.assignedCount} personelde aktif · {totals.availableCount} depoda hazır
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Bakımda / Arızalı</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{totals.maintenanceCount} Cihaz</div>
          <div className="text-xs text-slate-500 mt-1">
            {activeMaintenance.length > 0
              ? `Aktif servis: ${activeMaintenance[0].asset_code}`
              : 'Şu an arızalı cihaz bulunmuyor'}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Kritik Stok Uyarısı</span>
            <div
              className={`p-2 rounded-xl ${
                inventoryStats.lowStockCount > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {inventoryStats.lowStockCount > 0 ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {inventoryStats.lowStockCount} Kalem
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Toplam {inventoryStats.totalItems} sarf kalemi · {formatTRY(inventoryStats.inventoryValue)}
          </div>
        </div>
      </div>

      {/* Middle grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Distribution */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Kategori Bazlı Demirbaş Dağılımı</h3>
              <p className="text-xs text-slate-500">Adet ve toplam yatırım tutarı</p>
            </div>
            <button
              onClick={() => onNavigate('assets')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Tümünü Gör <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-4">
            {byCategory.map((cat) => {
              const pct = Math.round((cat.count / maxCatCount) * 100);
              return (
                <div key={cat.category}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{cat.category}</span>
                    <span className="text-slate-500">
                      <strong className="text-slate-900">{cat.count} adet</strong> ·{' '}
                      {formatTRY(cat.value)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Critical Stock Panel */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Boxes className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-semibold text-slate-900">Kritik Seviyedeki Stoklar</h3>
            </div>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Stok Yönetimi
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-400">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
              <p className="text-sm font-medium text-slate-700">Tüm stoklar yeterli seviyede</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{item.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {item.sku} · {item.location}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-rose-700">
                      {item.quantity} {item.unit}
                    </div>
                    <div className="text-[10px] text-rose-600">Min: {item.min_quantity}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Son Sistem Hareketleri</h3>
            <p className="text-xs text-slate-500">Zimmet, stok ve bakım işlemlerinin canlı kaydı</p>
          </div>
          <button
            onClick={() => onNavigate('logs')}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Tüm Geçmiş <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recentLogs.map((log) => (
            <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px] font-semibold shrink-0">
                  {log.entity_name}
                </span>
                <span className="text-sm text-slate-700 truncate">{log.description}</span>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{log.created_at}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
