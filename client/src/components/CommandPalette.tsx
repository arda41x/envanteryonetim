import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Calculator,
  ClipboardCheck,
  Package,
  Search,
  Settings,
  Users,
  Wrench
} from 'lucide-react';
import { api } from '../api';
import type { GlobalSearchResult } from '../types';
import { AssetStatusBadge } from './Badge';

export function CommandPalette({
  open,
  isAdmin = false,
  onClose,
  onNavigate,
  onOpenAsset
}: {
  open: boolean;
  isAdmin?: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  onOpenAsset: (assetId: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResult>({
    assets: [],
    employees: [],
    inventory: []
  });
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults({ assets: [], employees: [], inventory: [] });
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ assets: [], employees: [], inventory: [] });
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.search(trimmed);
        setResults(res);
      } finally {
        setSearching(false);
      }
    }, 160);
    return () => clearTimeout(t);
  }, [query, open]);

  if (!open) return null;

  const quickNav = [
    { id: 'assets', label: 'Demirbaş Listesine Git', icon: Package },
    { id: 'assignments', label: 'Zimmet Yönetimi & Tutanaklar', icon: ClipboardCheck },
    ...(isAdmin ? [{ id: 'inventory', label: 'Sarf Malzeme & Stok Kontrolü', icon: Boxes }] : []),
    { id: 'maintenance', label: 'Bakım & Servis Kayıtları', icon: Wrench },
    ...(isAdmin
      ? [
          { id: 'reports', label: 'Amortisman & Finans Raporları', icon: Calculator },
          { id: 'settings', label: 'Kurum Ayarları', icon: Settings }
        ]
      : [])
  ];

  const hasResults =
    results.assets.length > 0 ||
    (isAdmin && results.employees.length > 0) ||
    (isAdmin && results.inventory.length > 0);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] bg-zinc-950/60 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-100 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Demirbaş kodu, seri no, fatura, personel veya stok ara..."
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border border-zinc-200 dark:border-zinc-700">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {!query.trim() ? (
            <div>
              <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Hızlı Geçiş
              </div>
              {quickNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-zinc-400" />
                      {item.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                );
              })}
            </div>
          ) : searching ? (
            <div className="py-8 text-center text-xs text-zinc-400">Aranıyor...</div>
          ) : !hasResults ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              "{query}" için eşleşen kayıt bulunamadı.
            </div>
          ) : (
            <>
              {results.assets.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Demirbaşlar
                  </div>
                  {results.assets.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        onOpenAsset(a.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#059669] dark:text-[#34D399]">
                            {a.code}
                          </span>
                          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {a.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono">
                          {a.serial_number} · {a.branch}
                        </div>
                      </div>
                      <AssetStatusBadge status={a.status} />
                    </button>
                  ))}
                </div>
              )}

              {isAdmin && results.employees.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Personel
                  </div>
                  {results.employees.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => {
                        onNavigate('employees');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-zinc-400" />
                        <div>
                          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {e.full_name}
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {e.employee_no} · {e.department} ({e.branch})
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {isAdmin && results.inventory.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Sarf Malzemeler
                  </div>
                  {results.inventory.map((i) => (
                    <button
                      key={i.id}
                      onClick={() => {
                        onNavigate('inventory');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer text-left"
                    >
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {i.name}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono">
                          {i.sku} · {i.branch}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          i.quantity <= i.min_quantity ? 'text-rose-600' : 'text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {i.quantity} {i.unit}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
