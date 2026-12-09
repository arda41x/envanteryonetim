import { useState } from 'react';
import { Calendar, Globe, LogIn, Menu, Play, X } from 'lucide-react';
import { useLang } from '../i18n';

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
  const { lang, setLang } = useLang();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const isEn = lang === 'en';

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
            {isEn ? 'What We Offer' : 'Ne Sunuyoruz'}
          </button>
          <button type="button" onClick={() => goSection('modules')} className="hover:text-[#059669] transition cursor-pointer">
            {isEn ? 'Modules' : 'Modüller'}
          </button>
          <button type="button" onClick={() => goSection('faq')} className="hover:text-[#059669] transition cursor-pointer">
            {isEn ? 'FAQ' : 'SSS'}
          </button>
          <button type="button" onClick={() => goSection('contact')} className="hover:text-[#059669] transition cursor-pointer">
            {isEn ? 'Contact' : 'İletişim'}
          </button>
        </nav>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          {demoEnabled && (
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-3.5 py-2 rounded-lg border border-zinc-200 bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{isEn ? 'Live Demo' : 'Canlı Demo'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onGoAuth('login')}
            className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 text-zinc-500" />
            <span>{isEn ? 'Sign In' : 'Kullanıcı Girişi'}</span>
          </button>
          <button
            type="button"
            onClick={() => goSection('contact')}
            className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{isEn ? 'Request Demo' : 'Demo Talep Edin'}</span>
          </button>

          {/* TR / EN Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="px-2.5 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
              aria-label="Dil Seçimi"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-500" />
              <span>{lang.toUpperCase()}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-32 rounded-xl bg-white border border-zinc-200 shadow-lg p-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setLang('tr');
                    setLangOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    lang === 'tr' ? 'bg-[#ECFDF5] text-[#059669] font-semibold' : 'text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  Türkçe (TR)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLang('en');
                    setLangOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    lang === 'en' ? 'bg-[#ECFDF5] text-[#059669] font-semibold' : 'text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  English (EN)
                </button>
              </div>
            )}
          </div>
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
            <button type="button" onClick={() => goSection('platform')} className="py-1.5 text-left">
              {isEn ? 'What We Offer' : 'Ne Sunuyoruz'}
            </button>
            <button type="button" onClick={() => goSection('modules')} className="py-1.5 text-left">
              {isEn ? 'Modules' : 'Modüller'}
            </button>
            <button type="button" onClick={() => goSection('faq')} className="py-1.5 text-left">
              {isEn ? 'FAQ' : 'SSS'}
            </button>
            <button type="button" onClick={() => goSection('contact')} className="py-1.5 text-left">
              {isEn ? 'Contact' : 'İletişim'}
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setLang('tr')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                lang === 'tr' ? 'bg-[#ECFDF5] border-[#059669] text-[#059669]' : 'border-zinc-200 text-zinc-600'
              }`}
            >
              TR
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                lang === 'en' ? 'bg-[#ECFDF5] border-[#059669] text-[#059669]' : 'border-zinc-200 text-zinc-600'
              }`}
            >
              EN
            </button>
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
                {isEn ? 'Live Demo' : 'Canlı Demo'}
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
              {isEn ? 'Sign In' : 'Kullanıcı Girişi'}
            </button>
            <button
              type="button"
              onClick={() => goSection('contact')}
              className="w-full py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold"
            >
              {isEn ? 'Request Demo' : 'Demo Talep Edin'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
