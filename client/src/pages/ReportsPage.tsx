import { useEffect, useState } from 'react';
import { Calculator, Download, Printer } from 'lucide-react';
import type { DepreciationRow } from '../types';
import { api, formatTRY } from '../api';
import { AssetStatusBadge } from '../components/Badge';

export function ReportsPage({ onOpenAsset }: { onOpenAsset: (id: number) => void }) {
  const [rows, setRows] = useState<DepreciationRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDepreciationReport()
      .then(setRows)
      .finally(() => setLoading(false));
  }, []);

  const totalPurchase = rows.reduce((s, r) => s + r.purchase_price, 0);
  const totalAccumulated = rows.reduce((s, r) => s + r.accumulatedDepreciation, 0);
  const totalBook = rows.reduce((s, r) => s + r.bookValue, 0);
  const totalMaint = rows.reduce((s, r) => s + r.totalMaintenanceCost, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Amortisman Cetveli & Finansal Değerleme
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Doğrusal amortisman yöntemine göre brüt maliyet, birikmiş yıpranma ve güncel net defter
            değeri
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/export/depreciation.csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Download className="w-3.5 h-3.5" />
            Amortisman CSV
          </a>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] hover:bg-zinc-800 dark:hover:bg-blue-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Raporu Yazdır
          </button>
        </div>
      </div>

      <div className="printable-area space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
            <div className="text-xs text-zinc-500">Brüt Aktif Maliyet</div>
            <div className="text-xl font-extrabold text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
              {formatTRY(totalPurchase)}
            </div>
          </div>
          <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
            <div className="text-xs text-zinc-500">Birikmiş Amortisman</div>
            <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              -{formatTRY(totalAccumulated)}
            </div>
          </div>
          <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
            <div className="text-xs text-zinc-500">Güncel Net Defter Değeri</div>
            <div className="text-xl font-extrabold text-[#059669] dark:text-[#34D399] mt-1 tabular-nums">
              {formatTRY(totalBook)}
            </div>
          </div>
          <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
            <div className="text-xs text-zinc-500">Kümülatif Bakım Gideri</div>
            <div className="text-xl font-extrabold text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
              {formatTRY(totalMaint)}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50/90 dark:bg-[#0F1419]/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Demirbaş</th>
                  <th className="px-4 py-3">Alım / Ömür</th>
                  <th className="px-4 py-3 text-right">Alım Tutarı</th>
                  <th className="px-4 py-3 text-right">Birikmiş Amort.</th>
                  <th className="px-4 py-3 text-right">Net Defter Değeri</th>
                  <th className="px-4 py-3 w-36">Yıpranma</th>
                  <th className="px-4 py-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 tabular-nums">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-zinc-400">
                      Amortisman hesaplanıyor...
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => onOpenAsset(r.id)}
                      className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 cursor-pointer transition"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-[#059669] dark:text-[#34D399]">
                          {r.code}
                        </div>
                        <div className="font-semibold text-zinc-950 dark:text-zinc-100">
                          {r.name}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-600 dark:text-zinc-300">
                        <div>{r.purchase_date}</div>
                        <div className="text-[10px] text-zinc-400">{r.useful_life_years} yıl</div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                        {formatTRY(r.purchase_price)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        -{formatTRY(r.accumulatedDepreciation)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
                        {formatTRY(r.bookValue)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                r.depreciationPercent >= 80
                                  ? 'bg-rose-500'
                                  : r.depreciationPercent >= 45
                                    ? 'bg-amber-500'
                                    : 'bg-blue-600'
                              }`}
                              style={{ width: `${r.depreciationPercent}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-zinc-500 w-9 text-right">
                            %{r.depreciationPercent}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <AssetStatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!loading && rows.length === 0 && (
            <div className="p-10 text-center text-zinc-400 text-xs flex flex-col items-center gap-2">
              <Calculator className="w-5 h-5" />
              Hesaplanacak demirbaş kaydı yok.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
