import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, QrCode } from 'lucide-react';
import type { Asset, CompanySettings } from '../types';
import { Modal } from './Modal';

export function BulkQrPrintModal({
  open,
  assets,
  settings,
  onClose
}: {
  open: boolean;
  assets: Asset[];
  settings: CompanySettings | null;
  onClose: () => void;
}) {
  const [qrMap, setQrMap] = useState<Record<number, string>>({});
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!open || assets.length === 0) return;
    let cancelled = false;
    setGenerating(true);

    Promise.all(
      assets.map(async (a) => {
        const payload = JSON.stringify({
          code: a.code,
          name: a.name,
          serial: a.serial_number,
          branch: a.branch
        });
        const url = await QRCode.toDataURL(payload, { width: 120, margin: 1 });
        return [a.id, url] as const;
      })
    )
      .then((entries) => {
        if (!cancelled) setQrMap(Object.fromEntries(entries));
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, assets]);

  const companyName = settings?.company_name || 'VarlıkPro Kurumsal A.Ş.';
  const pageCount = Math.max(1, Math.ceil(assets.length / 24));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Toplu A4 QR Etiket Sayfası"
      subtitle={`A4 sayfa başına 24 etiket (3×8 düzen) · ${assets.length} demirbaş · ${pageCount} sayfa`}
      size="lg"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800 no-print">
          <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-blue-600" />
            Yazdırma penceresinde <strong>A4</strong> seçip <strong>PDF olarak kaydet</strong> veya
            doğrudan etiket kağıdına basın.
          </div>
          <button
            type="button"
            disabled={generating || assets.length === 0}
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            A4 Yazdır / PDF Kaydet ({assets.length})
          </button>
        </div>

        {generating ? (
          <div className="py-12 text-center text-xs text-zinc-400">
            {assets.length} adet QR etiketi hazırlanıyor...
          </div>
        ) : assets.length === 0 ? (
          <div className="py-12 text-center text-xs text-zinc-400">
            Etiket oluşturulacak demirbaş bulunamadı.
          </div>
        ) : (
          <div className="printable-area max-h-[60vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-white text-zinc-950 p-2 rounded-xl">
              {assets.map((a) => (
                <div
                  key={a.id}
                  className="border border-dashed border-zinc-300 rounded-lg p-2.5 flex items-center gap-2.5 bg-white break-inside-avoid"
                >
                  {qrMap[a.id] ? (
                    <img
                      src={qrMap[a.id]}
                      alt={a.code}
                      className="w-16 h-16 shrink-0 border border-zinc-200 rounded p-0.5 bg-white"
                    />
                  ) : (
                    <div className="w-16 h-16 shrink-0 bg-zinc-100 rounded" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                      {companyName}
                    </div>
                    <div className="font-mono text-[11px] font-bold text-zinc-950 truncate mt-0.5">
                      {a.code}
                    </div>
                    <div className="text-[10px] font-medium text-zinc-800 truncate">{a.name}</div>
                    <div className="text-[9px] font-mono text-zinc-500 truncate mt-0.5">
                      SN: {a.serial_number}
                    </div>
                    <div className="text-[9px] text-zinc-400 truncate">{a.branch}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
