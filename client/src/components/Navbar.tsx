import { useState } from 'react';
import { Calendar, LogIn, Menu, Play, X } from 'lucide-react';

export function Navbar({
  demoEnabled = true,
  onGoAuth,
  onEnterDemo,
  onGoHome
}: {
  demoEnabled?: boolean;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
  onGoHome?: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function goSection(hash: string) {
    setMobileOpen(false);
    if (window.location.pathname !== '/' && onGoHome) {
      onGoHome();
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-zinc-200/80">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <a
          href="/"
          onClick={(e) => {
            if (onGoHome) {
              e.preventDefault();
              onGoHome();
            }
          }}
          className="flex items-center gap-2 shrink-0 group"
        >
          <span className="w-8 h-8 rounded-lg bg-[#059669] text-white font-display font-extrabold text-sm flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            V
          </span>
          <span className="font-display font-extrabold text-lg tracking-tight bg-gradient-to-r from-[#059669] to-[#065F46] bg-clip-text text-transparent">
            varlıkpro
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-zinc-700">
          <button type="button" onClick={() => goSection('platform')} className="hover:text-[#059669] transition cursor-pointer">
            Ne Sunuyoruz
          </button>
          <button type="button" onClick={() => goSection('modules')} className="hover:text-[#059669] transition cursor-pointer">
            Modüller
          </button>
          <button type="button" onClick={() => goSection('faq')} className="hover:text-[#059669] transition cursor-pointer">
            SSS
          </button>
          <button type="button" onClick={() => goSection('contact')} className="hover:text-[#059669] transition cursor-pointer">
            İletişim
          </button>
        </nav>

        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          {demoEnabled && (
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-3.5 py-2 rounded-lg border border-zinc-200 bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Canlı Demo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onGoAuth('login')}
            className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 text-zinc-500" />
            <span>Kullanıcı Girişi</span>
          </button>
          <button
            type="button"
            onClick={() => goSection('contact')}
            className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Demo Talep Edin</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="sm:hidden p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          aria-label="Menü"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="sm:hidden border-t border-zinc-200 bg-white px-5 py-4 space-y-3">
          <div className="flex flex-col gap-2 text-xs font-semibold text-zinc-700">
            <button type="button" onClick={() => goSection('platform')} className="py-1.5 text-left">Ne Sunuyoruz</button>
            <button type="button" onClick={() => goSection('modules')} className="py-1.5 text-left">Modüller</button>
            <button type="button" onClick={() => goSection('faq')} className="py-1.5 text-left">SSS</button>
            <button type="button" onClick={() => goSection('contact')} className="py-1.5 text-left">İletişim</button>
          </div>
          <div className="pt-3 border-t border-zinc-200 flex flex-col gap-2">
            {demoEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onEnterDemo();
                }}
                className="w-full py-2.5 rounded-lg bg-[#ECFDF5] text-[#065F46] text-xs font-semibold"
              >
                Canlı Demo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onGoAuth('login');
              }}
              className="w-full py-2.5 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-800"
            >
              Kullanıcı Girişi
            </button>
            <button
              type="button"
              onClick={() => goSection('contact')}
              className="w-full py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold"
            >
              Demo Talep Edin
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
