import { ArrowLeft, LayoutDashboard } from 'lucide-react';

export function NotFoundPage({
  path,
  onGoHome,
  onGoPanel
}: {
  path: string;
  onGoHome: () => void;
  onGoPanel: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F3F4F6] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#131620] rounded-2xl border border-white/[0.09] p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white text-[#0B0D12] font-bold text-lg mx-auto">
          V
        </div>

        <div className="space-y-2">
          <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-400">
            Hata 404
          </div>
          <h1 className="text-2xl font-semibold text-white">Aradığınız sayfa bulunamadı</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            <span className="font-mono text-xs text-zinc-200 bg-white/[0.06] px-1.5 py-0.5 rounded">
              {path}
            </span>{' '}
            adresi sistemde kayıtlı değil veya taşınmış olabilir.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            onClick={onGoHome}
            className="w-full sm:w-auto h-10 px-5 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ana Sayfaya Dön
          </button>
          <button
            onClick={onGoPanel}
            className="w-full sm:w-auto h-10 px-5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/[0.1] text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Panele Git
          </button>
        </div>
      </div>
    </div>
  );
}
