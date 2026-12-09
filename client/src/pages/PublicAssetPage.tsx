import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  MapPin,
  Package,
  QrCode,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { Navbar } from '../components/Navbar';

type PublicAssetData = {
  code: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serial_number: string;
  tag_code?: string;
  branch: string;
  location: string;
  status: string;
  warranty_end?: string;
  assigned_employee_name?: string | null;
  company_name: string;
  company_logo_url?: string;
};

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  assigned: { label: 'Zimmetli / Aktif', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  available: { label: 'Depoda Müsait', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  maintenance: { label: 'Serviste / Bakımda', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  lost: { label: 'Kayıp / Çalıntı', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
  retired: { label: 'Hurda / Arşiv', cls: 'bg-zinc-200 text-zinc-700 border-zinc-300' }
};

export function PublicAssetPage({
  code,
  demoEnabled = true,
  onGoHome,
  onGoAuth,
  onEnterDemo
}: {
  code: string;
  demoEnabled?: boolean;
  onGoHome: () => void;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
}) {
  const [asset, setAsset] = useState<PublicAssetData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetch(`/api/public/asset/${encodeURIComponent(code)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Varlık bulunamadı.');
        if (alive) setAsset(data);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Demirbaş yüklenemedi.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [code]);

  const statusInfo = asset
    ? STATUS_MAP[asset.status] || { label: asset.status, cls: 'bg-zinc-100 text-zinc-700 border-zinc-200' }
    : null;

  return (
    <div className="min-h-screen bg-[#ECFDF5]/40 text-zinc-900 flex flex-col">
      <Navbar
        demoEnabled={demoEnabled}
        onGoAuth={onGoAuth}
        onEnterDemo={onEnterDemo}
        onGoHome={onGoHome}
      />

      <main className="flex-1 px-5 py-12 flex items-center justify-center">
        <div className="max-w-xl w-full">
          {loading ? (
            <div className="bg-white rounded-2xl border border-zinc-200 p-10 text-center space-y-3 shadow-sm">
              <div className="w-7 h-7 mx-auto rounded-full border-2 border-[#059669] border-t-transparent animate-spin" />
              <p className="text-xs text-zinc-500">QR varlık kartı doğrulanıyor...</p>
            </div>
          ) : error || !asset ? (
            <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 mx-auto rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <QrCode className="w-6 h-6" />
              </div>
              <h1 className="text-lg font-bold text-zinc-950">Varlık Bulunamadı</h1>
              <p className="text-xs text-zinc-600">{error || `${code} kodlu kayıt bulunamadı.`}</p>
              <button
                type="button"
                onClick={onGoHome}
                className="px-4 py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Ana Sayfaya Dön
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg overflow-hidden">
              <div className="bg-[#0F1419] text-white p-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#34D399] truncate">
                      {asset.company_name} · Doğrulanmış QR Kartı
                    </div>
                    <h1 className="font-display text-lg font-bold text-white truncate">
                      {asset.code}
                    </h1>
                  </div>
                </div>
                {statusInfo && (
                  <span className={`px-3 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${statusInfo.cls}`}>
                    {statusInfo.label}
                  </span>
                )}
              </div>

              <div className="p-6 space-y-5">
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-[#059669]">
                    {asset.category}
                  </div>
                  <h2 className="font-display text-xl font-bold text-zinc-950 mt-0.5">
                    {asset.name}
                  </h2>
                  <p className="text-xs font-mono text-zinc-500 mt-1">
                    {asset.brand} {asset.model} · SN: {asset.serial_number}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#ECFDF5]/60 border border-emerald-200/80 space-y-1">
                    <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#059669]" />
                      Şube & Konum
                    </div>
                    <div className="font-semibold text-zinc-900">{asset.branch}</div>
                    <div className="text-zinc-600 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {asset.location}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                    <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#059669]" />
                      Zimmet / Sorumlu
                    </div>
                    <div className="font-semibold text-zinc-900">
                      {asset.assigned_employee_name || 'Depoda / Sorumlu Atanmamış'}
                    </div>
                    <div className="text-zinc-500 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Garanti: {asset.warranty_end || 'Belirtilmemiş'}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    VarlıkPro canlı sicil kaydıyla eşleşti
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onGoHome}
                      className="px-3.5 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      Ana Sayfa
                    </button>
                    <button
                      type="button"
                      onClick={() => onGoAuth('login')}
                      className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Package className="w-3.5 h-3.5" />
                      Panelde Aç
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
