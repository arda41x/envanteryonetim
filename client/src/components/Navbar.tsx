import { useEffect, useState } from 'react';
import { Calendar, Globe, LayoutDashboard, LogIn, Menu, Moon, Play, Sun, X } from 'lucide-react';
import { SUPPORTED_LANGS, useLang, type Lang } from '../i18n';
import { ACCENT_THEMES } from '../accentTheme';
import { AccentPicker, useAccentTheme } from './AccentPicker';
import type { AuthUser } from '../types';

export function Navbar({
  demoEnabled = true,
  loggedInUser = null,
  onGoPanel,
  onGoAuth,
  onEnterDemo,
  onGoHome
}: {
  demoEnabled?: boolean;
  loggedInUser?: AuthUser | null;
  onGoPanel?: () => void;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
  onGoHome?: () => void;
}) {
  const { lang, setLang, t, currentLangOption } = useLang();
  const { accent, selectAccent } = useAccentTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vp_theme') !== 'light';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('vp_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  function toggleTheme() {
    setIsDark((prev) => {
      const next = !prev;
      window.dispatchEvent(new CustomEvent('vp-theme-change', { detail: next }));
      return next;
    });
  }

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
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-[#0F1419]/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-white/10">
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
          <span className="w-8 h-8 rounded-lg bg-white text-zinc-950 border border-zinc-200 font-display font-extrabold text-sm flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            V
          </span>
          <span className="font-display font-extrabold text-lg tracking-tight bg-gradient-to-r from-[#059669] to-[#065F46] dark:from-[#34D399] dark:to-[#059669] bg-clip-text text-transparent">
            varlıkpro
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
          <button type="button" onClick={() => goSection('platform')} className="hover:text-[#059669] dark:hover:text-[#34D399] transition cursor-pointer">
            {t.navOffer}
          </button>
          <button type="button" onClick={() => goSection('modules')} className="hover:text-[#059669] dark:hover:text-[#34D399] transition cursor-pointer">
            {t.navModules}
          </button>
          <button type="button" onClick={() => goSection('faq')} className="hover:text-[#059669] dark:hover:text-[#34D399] transition cursor-pointer">
            {t.navFaq}
          </button>
          <button type="button" onClick={() => goSection('contact')} className="hover:text-[#059669] dark:hover:text-[#34D399] transition cursor-pointer">
            {t.navContact}
          </button>
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {demoEnabled && (
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-[#059669]/40 bg-[#ECFDF5] dark:bg-[#059669]/15 hover:bg-[#D1FAE5] dark:hover:bg-[#059669]/25 text-[#065F46] dark:text-[#34D399] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{t.liveDemo}</span>
            </button>
          )}
          {loggedInUser && onGoPanel ? (
            <button
              type="button"
              onClick={onGoPanel}
              className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{`${t.openPanel} (${loggedInUser.full_name.split(' ')[0]})`}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onGoAuth('login')}
              className="px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.12] text-zinc-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{t.signIn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => goSection('contact')}
            className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{t.requestDemo}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Tema Değiştir"
            title={isDark ? 'Beyaz Temaya Geç' : 'Koyu Temaya Geç'}
            className="p-2 rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.12] text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-zinc-600" />}
          </button>

          {/* 6-Color Accent Picker */}
          <AccentPicker />

          {/* Multi-Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.12] text-zinc-700 dark:text-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              aria-label="Dil Seçimi"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{currentLangOption.flag}</span>
              <span>{lang.toUpperCase()}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto rounded-xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/15 shadow-xl p-1.5 z-50 grid grid-cols-2 gap-1">
                {SUPPORTED_LANGS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLang(opt.code);
                      setLangOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer flex items-center justify-between gap-1.5 transition ${
                      lang === opt.code
                        ? 'bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#059669] dark:text-[#34D399] font-semibold'
                        : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="truncate inline-flex items-center gap-1.5">
                      <span>{opt.flag}</span>
                      <span className="truncate">{opt.nativeName}</span>
                    </span>
                    <span className="text-[10px] opacity-60 shrink-0">{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 rounded-lg text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
          aria-label="Menü"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0F1419] px-5 py-4 space-y-3.5">
          <div className="flex flex-col gap-1 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            <button type="button" onClick={() => goSection('platform')} className="py-2 text-left">
              {t.navOffer}
            </button>
            <button type="button" onClick={() => goSection('modules')} className="py-2 text-left">
              {t.navModules}
            </button>
            <button type="button" onClick={() => goSection('faq')} className="py-2 text-left">
              {t.navFaq}
            </button>
            <button type="button" onClick={() => goSection('contact')} className="py-2 text-left">
              {t.navContact}
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 py-2.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center gap-1.5"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? t.lightTheme : t.darkTheme}</span>
            </button>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Dil Seçimi"
              className="flex-1 py-2.5 px-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#161C24] text-zinc-700 dark:text-zinc-200"
            >
              {SUPPORTED_LANGS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.flag} {opt.nativeName} ({opt.label})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">Ana Renk:</span>
            <div className="flex items-center gap-2">
              {ACCENT_THEMES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => selectAccent(th.id)}
                  title={th.name}
                  className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                    accent === th.id ? 'border-zinc-950 dark:border-white scale-110' : 'border-transparent opacity-80'
                  }`}
                  style={{ backgroundColor: th.primary }}
                />
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-zinc-200 dark:border-white/10 flex flex-col gap-2">
            {demoEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onEnterDemo();
                }}
                className="w-full py-2.5 rounded-lg bg-[#ECFDF5] text-[#065F46] text-xs font-semibold"
              >
                {t.liveDemo}
              </button>
            )}
            {loggedInUser && onGoPanel ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onGoPanel();
                }}
                className="w-full py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold"
              >
                {`${t.openPanel} (${loggedInUser.full_name.split(' ')[0]})`}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onGoAuth('login');
                }}
                className="w-full py-2.5 rounded-lg border border-zinc-300 dark:border-white/20 bg-white dark:bg-white/[0.06] text-xs font-semibold text-zinc-800 dark:text-zinc-100"
              >
                {t.signIn}
              </button>
            )}
            <button
              type="button"
              onClick={() => goSection('contact')}
              className="w-full py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold"
            >
              {t.requestDemo}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
