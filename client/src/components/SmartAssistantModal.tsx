import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, Sparkles, X } from 'lucide-react';
import type {
  Asset,
  InventoryItem,
  MaintenanceRecord,
  SoftwareLicense
} from '../types';
import { formatTRY } from '../api';
import { AssetStatusBadge } from './Badge';

interface AssistantItem {
  id: number;
  code: string;
  title: string;
  sub: string;
  right: string;
  status?: Asset['status'];
  assetId?: number;
  tab: string;
}

const SUGGESTIONS = [
  'En pahalı 5 demirbaş',
  'Depoda boşta duran cihazlar',
  'Servisteki cihazlar',
  'Garantisi yaklaşanlar',
  'Kritik stok kalemleri',
  'Yenilenecek lisanslar'
];

export function SmartAssistantModal({
  open,
  onClose,
  assets,
  inventory,
  maintenance,
  licenses,
  onOpenAsset,
  onNavigate
}: {
  open: boolean;
  onClose: () => void;
  assets: Asset[];
  inventory: InventoryItem[];
  maintenance: MaintenanceRecord[];
  licenses: SoftwareLicense[];
  onOpenAsset: (id: number) => void;
  onNavigate: (tab: string) => void;
}) {
  const [query, setQuery] = useState('En pahalı 5 demirbaş');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const result = useMemo((): { summary: string; items: AssistantItem[] } => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        summary: `Toplam ${assets.length} demirbaş, ${inventory.length} sarf kalemi ve ${licenses.length} yazılım lisansı analiz edilmeye hazır.`,
        items: assets.slice(0, 6).map((a) => ({
          id: a.id,
          code: a.code,
          title: a.name,
          sub: `${a.brand} · ${a.branch} · ${a.assigned_employee_name || a.location}`,
          right: formatTRY(a.purchase_price),
          status: a.status as Asset['status'] | undefined,
          assetId: a.id,
          tab: 'assets'
        }))
      };
    }

    if (q.includes('pahalı') || q.includes('değerli') || q.includes('yüksek')) {
      const top = [...assets].sort((a, b) => b.purchase_price - a.purchase_price).slice(0, 5);
      const sum = top.reduce((acc, x) => acc + (Number(x.purchase_price) || 0), 0);
      return {
        summary: `En yüksek bedelli 5 demirbaşın toplam alım değeri ${formatTRY(sum)}.`,
        items: top.map((a) => ({
          id: a.id,
          code: a.code,
          title: a.name,
          sub: `${a.brand} · ${a.branch}`,
          right: formatTRY(a.purchase_price),
          status: a.status,
          assetId: a.id,
          tab: 'assets'
        }))
      };
    }

    if (q.includes('boşta') || q.includes('depoda') || q.includes('müsait')) {
      const avail = assets.filter((a) => a.status === 'available');
      return {
        summary: `Depoda teslime hazır ${avail.length} adet demirbaş bulundu.`,
        items: avail.map((a) => ({
          id: a.id,
          code: a.code,
          title: a.name,
          sub: `${a.branch} · ${a.location}`,
          right: formatTRY(a.purchase_price),
          status: a.status,
          assetId: a.id,
          tab: 'assets'
        }))
      };
    }

    if (q.includes('servis') || q.includes('bakım') || q.includes('arıza')) {
      const activeMaint = maintenance.filter((m) => m.status !== 'completed');
      return {
        summary: `Şu anda ${activeMaint.length} aktif bakım/servis kaydı bulunuyor.`,
        items: activeMaint.map((m) => ({
          id: m.id,
          code: m.asset_code,
          title: m.asset_name,
          sub: `${m.vendor} · ${m.issue}`,
          right: formatTRY(m.cost),
          status: 'maintenance' as const,
          assetId: m.asset_id,
          tab: 'maintenance'
        }))
      };
    }

    if (q.includes('stok') || q.includes('kritik') || q.includes('sarf')) {
      const low = inventory.filter((i) => i.quantity <= i.min_quantity);
      return {
        summary: `Minimum seviyenin altında ${low.length} kritik sarf stok kalemi var.`,
        items: low.map((i) => ({
          id: i.id,
          code: i.sku,
          title: i.name,
          sub: `${i.branch} · Kritik eşik: ${i.min_quantity} ${i.unit}`,
          right: `${i.quantity} ${i.unit}`,
          assetId: undefined,
          tab: 'inventory'
        }))
      };
    }

    if (q.includes('lisans') || q.includes('yazılım')) {
      return {
        summary: `Sistemde kayıtlı ${licenses.length} kurumsal yazılım lisansı listelendi.`,
        items: licenses.map((l) => ({
          id: l.id,
          code: l.vendor,
          title: l.name,
          sub: `Yenileme: ${l.renewal_date} · ${l.seats_used}/${l.seats_total} koltuk`,
          right: formatTRY(l.annual_cost),
          assetId: undefined,
          tab: 'licenses'
        }))
      };
    }

    if (q.includes('garanti')) {
      const near = assets.filter((a) => {
        if (!a.warranty_end) return false;
        const days = Math.ceil((new Date(a.warranty_end).getTime() - Date.now()) / 86400000);
        return !Number.isNaN(days) && days <= 90;
      });
      return {
        summary: `90 gün içinde garantisi dolacak veya dolmuş ${near.length} varlık bulundu.`,
        items: near.map((a) => ({
          id: a.id,
          code: a.code,
          title: a.name,
          sub: `Bitiş: ${a.warranty_end} · ${a.branch}`,
          right: formatTRY(a.purchase_price),
          status: a.status,
          assetId: a.id,
          tab: 'assets'
        }))
      };
    }

    const matched = assets.filter((a) =>
      [a.code, a.name, a.brand, a.category, a.branch, a.location, a.assigned_employee_name || '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
    return {
      summary: `"${query}" araması için ${matched.length} demirbaş eşleşti.`,
      items: matched.slice(0, 8).map((a) => ({
        id: a.id,
        code: a.code,
        title: a.name,
        sub: `${a.brand} · ${a.branch} · ${a.assigned_employee_name || a.location}`,
        right: formatTRY(a.purchase_price),
        status: a.status,
        assetId: a.id,
        tab: 'assets'
      }))
    };
  }, [query, assets, inventory, maintenance, licenses]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#059669] dark:text-[#34D399] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                Akıllı Envanter Asistanı
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Türkçe soru sorun, anında canlı envanter verilerinizden yanıt alın
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Örn: Garantisi yaklaşanlar, Boşta cihazlar, MacBook, İstanbul..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#0F1419] border border-zinc-200 dark:border-white/15 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-[#059669]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setQuery(s)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-100 dark:bg-white/[0.06] hover:bg-[#ECFDF5] dark:hover:bg-[#059669]/20 text-zinc-700 dark:text-zinc-300 hover:text-[#059669] dark:hover:text-[#34D399] transition cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-[#ECFDF5] dark:bg-[#059669]/15 border border-emerald-200 dark:border-[#059669]/30 text-xs font-semibold text-[#065F46] dark:text-[#34D399]">
            {result.summary}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/[0.06] border border-zinc-200/80 dark:border-white/10 rounded-xl">
            {result.items.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Eşleşen kayıt bulunamadı. Farklı bir soru deneyin.
              </div>
            ) : (
              result.items.map((item) => (
                <button
                  key={`${item.tab}-${item.id}`}
                  type="button"
                  onClick={() => {
                    onClose();
                    if (item.assetId) onOpenAsset(item.assetId);
                    else onNavigate(item.tab);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 dark:hover:bg-white/[0.04] flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#059669] dark:text-[#34D399]">
                        {item.code}
                      </span>
                      <span className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                        {item.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate mt-0.5">{item.sub}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.status && <AssetStatusBadge status={item.status} />}
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {item.right}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
