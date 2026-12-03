import { Printer } from 'lucide-react';
import type { Asset } from '../types';
import { Modal } from './Modal';

function BarcodeSvg({ value }: { value: string }) {
  const bars: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    bars.push((code % 3) + 1, ((code >> 2) % 2) + 1, ((code >> 4) % 3) + 1, 1);
  }
  let x = 8;
  const rects = bars.map((w, idx) => {
    const isDark = idx % 2 === 0;
    const rx = x;
    x += w * 2.2;
    return isDark ? (
      <rect key={idx} x={rx} y={4} width={w * 2} height={44} fill="#0f172a" />
    ) : null;
  });

  return (
    <svg viewBox={`0 0 ${Math.max(x + 8, 180)} 56`} className="w-full h-14">
      {rects}
    </svg>
  );
}

export function AssetLabelModal({
  asset,
  onClose
}: {
  asset: Asset | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={!!asset}
      onClose={onClose}
      title="Demirbaş Etiketi Önizleme"
      subtitle="Fiziksel ürün üzerine yapıştırılan demirbaş takip etiketi"
    >
      {asset && (
        <div className="space-y-5">
          <div className="printable-area border-2 border-slate-900 rounded-xl p-5 bg-white max-w-md mx-auto">
            <div className="flex items-center justify-between border-b border-slate-300 pb-2 mb-3">
              <div>
                <div className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                  ŞİRKET DEMİRBAŞ ETİKETİ
                </div>
                <div className="text-lg font-extrabold text-slate-900 font-mono">
                  {asset.code}
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-semibold">
                {asset.category}
              </div>
            </div>

            <div className="text-sm font-semibold text-slate-900">{asset.name}</div>
            <div className="text-xs text-slate-600 mt-1 grid grid-cols-2 gap-1">
              <span>Marka: {asset.brand}</span>
              <span>Model: {asset.model}</span>
              <span className="col-span-2 font-mono text-[11px]">
                Seri No: {asset.serial_number}
              </span>
              <span className="col-span-2">Konum: {asset.location}</span>
            </div>

            <div className="mt-3 pt-2 border-t border-dashed border-slate-300">
              <BarcodeSvg value={`${asset.code}-${asset.serial_number}`} />
              <div className="text-center font-mono text-[11px] tracking-widest text-slate-700">
                *{asset.code}*
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 no-print">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
            >
              Kapat
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Etiketi Yazdır
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
