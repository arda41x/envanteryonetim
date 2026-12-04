import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Building2,
  Calculator,
  ChevronDown,
  ClipboardCheck,
  Cpu,
  Landmark,
  Menu,
  Package,
  QrCode,
  ShieldCheck,
  Sparkles,
  Truck,
  X
} from 'lucide-react';

const PRODUCT_ITEMS = [
  {
    icon: Package,
    title: 'Demirbaş Kataloğu',
    desc: 'Fotoğraflı varlık kartları, seri no ve yaşam döngüsü',
    href: '#moduller',
    accent: 'text-blue-400 bg-blue-500/10 border-blue-500/20'
  },
  {
    icon: ClipboardCheck,
    title: 'Zimmet & PDF Tutanak',
    desc: 'Resmi teslim belgeleri ve tek tıkla iade takibi',
    href: '#nasil-calisir',
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
  },
  {
    icon: QrCode,
    title: 'QR Etiket & Kamera Sayım',
    desc: 'Termal etiket baskısı ve anlık karekod okutma',
    href: '#moduller',
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
  },
  {
    icon: Calculator,
    title: 'VUK Amortisman & TCO',
    desc: 'Otomatik net defter değeri ve finansal raporlama',
    href: '#nasil-calisir',
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
  },
  {
    icon: Boxes,
    title: 'Sarf Malzeme & Stok',
    desc: 'Kritik eşik uyarıları ve depo hareket tarihçesi',
    href: '#moduller',
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20'
  },
  {
    icon: ShieldCheck,
    title: 'Rol & Denetim İzi',
    desc: 'Admin/Personel yetkileri ve zaman damgalı kayıtlar',
    href: '#moduller',
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20'
  }
];

const SOLUTION_ITEMS = [
  {
    icon: Cpu,
    title: 'Bilgi Teknolojileri (IT)',
    desc: 'Laptop, monitör, lisans ve teknik servis döngüsü',
    href: '#nasil-calisir'
  },
  {
    icon: Landmark,
    title: 'Finans & Muhasebe',
    desc: 'Doğrusal amortisman cetveli ve fatura eşleştirme',
    href: '#nasil-calisir'
  },
  {
    icon: Truck,
    title: 'Depo & Saha Operasyonu',
    desc: 'El terminali, araç filosu ve çok şubeli stok kontrolü',
    href: '#moduller'
  },
  {
    icon: Building2,
    title: 'Çok Şubeli Kurumlar',
    desc: 'İstanbul, Ankara, İzmir lokasyon bazlı konsolide görünüm',
    href: '#iletisim'
  }
];

export function Navbar({
  demoEnabled = true,
  onGoAuth,
  onEnterDemo
}: {
  demoEnabled?: boolean;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [openMenu, setOpenMenu] = useState<'product' | 'solutions' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 18);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(100, Math.round((y / max) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <div ref={navRef} className="sticky top-0 z-50 pt-3.5 px-4 sm:px-6">
      <div
        className={`relative max-w-6xl mx-auto rounded-2xl border transition-all duration-300 ${
          scrolled
            ? 'bg-[#090A0F]/88 border-white/[0.12] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)]'
            : 'bg-[#0B0C12]/65 border-white/[0.08] shadow-[0_12px_36px_-14px_rgba(0,0,0,0.75)]'
        } backdrop-blur-2xl`}
      >
        {/* Top specular highlight beam */}
        <div className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-blue-400/50 to-transparent" />
        {/* Subtle bottom scroll-progress hairline */}
        <div className="pointer-events-none absolute inset-x-4 bottom-0 h-[1.5px] overflow-hidden rounded-full">
          <div
            className="h-full bg-gradient-to-r from-blue-500/80 via-cyan-400/80 to-blue-500/80 transition-[width] duration-150 ease-out"
            style={{ width: `${scrollPct}%` }}
          />
        </div>

        <div className="h-[62px] px-4 sm:px-5 flex items-center justify-between gap-4">
          {/* Sculptural Brand Mark */}
          <a
            href="#"
            onClick={() => setOpenMenu(null)}
            className="flex items-center gap-3 group shrink-0"
          >
            <img
              src="/favicon.svg?v=2"
              alt="VarlıkPro Logo"
              className="w-8 h-8 rounded-[9px] shadow-sm group-hover:scale-105 transition duration-200"
            />
            <div className="flex flex-col">
              <span className="font-display font-extrabold text-[15px] tracking-[-0.02em] text-white leading-none">
                VarlıkPro
              </span>
              <span className="text-[10px] font-medium text-zinc-500 tracking-wide mt-0.5">
                Kurumsal Envanter
              </span>
            </div>
          </a>

          {/* Center Floating Pill Navigation Rail */}
          <nav className="hidden lg:flex items-center gap-0.5 p-1 rounded-full bg-white/[0.03] border border-white/[0.07]">
            <button
              onClick={() => setOpenMenu(openMenu === 'product' ? null : 'product')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition inline-flex items-center gap-1 cursor-pointer ${
                openMenu === 'product'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              Ürün
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  openMenu === 'product' ? 'rotate-180 text-blue-400' : ''
                }`}
              />
            </button>

            <button
              onClick={() => setOpenMenu(openMenu === 'solutions' ? null : 'solutions')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition inline-flex items-center gap-1 cursor-pointer ${
                openMenu === 'solutions'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              Çözümler
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  openMenu === 'solutions' ? 'rotate-180 text-blue-400' : ''
                }`}
              />
            </button>

            <a
              href="#fiyatlandirma"
              onClick={() => setOpenMenu(null)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
            >
              Fiyatlandırma
            </a>
            <a
              href="#sss"
              onClick={() => setOpenMenu(null)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
            >
              SSS
            </a>
            <a
              href="#iletisim"
              onClick={() => setOpenMenu(null)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
            >
              İletişim
            </a>
          </nav>

          {/* Right Action Cluster */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {demoEnabled && (
              <button
                onClick={onEnterDemo}
                className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                Canlı Demo
              </button>
            )}

            <button
              onClick={() => onGoAuth('login')}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-200 bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] transition cursor-pointer"
            >
              Giriş Yap
            </button>

            <button
              onClick={() => onGoAuth('register')}
              className="group relative px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-600 shadow-[0_1px_0_0_rgba(255,255,255,0.28)_inset,0_8px_24px_-6px_rgba(37,99,235,0.75)] transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              Ücretsiz Başla
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.06] cursor-pointer"
            aria-label="Menü"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mega Menu: Ürün */}
        {openMenu === 'product' && (
          <div className="hidden lg:grid grid-cols-12 gap-4 p-4 border-t border-white/[0.07] bg-[#090A0F]/95 rounded-b-2xl">
            <div className="col-span-8 grid grid-cols-2 gap-2">
              {PRODUCT_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.title}
                    href={item.href}
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-3 p-3 rounded-xl hover:bg-white/[0.04] border border-transparent hover:border-white/[0.07] transition group"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${item.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-blue-400 transition">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                        {item.desc}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>

            <div className="col-span-4 rounded-xl border border-white/[0.08] bg-gradient-to-br from-blue-950/40 via-[#0C0E15] to-[#090A0F] p-4 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-[10px] font-bold text-blue-300">
                  <Sparkles className="w-3 h-3" /> Canlı Çalışma Alanı
                </span>
                <div className="text-sm font-bold text-white mt-2.5">
                  Kurulum yapmadan sistemi inceleyin
                </div>
                <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                  18 gerçekçi demirbaş, 3 şube, QR tarayıcı ve amortisman raporlarıyla canlı panele
                  tek tıkla geçin.
                </p>
              </div>
              <button
                onClick={() => {
                  setOpenMenu(null);
                  if (demoEnabled) onEnterDemo();
                  else onGoAuth('register');
                }}
                className="mt-4 w-full py-2.5 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {demoEnabled ? 'Canlı Paneli Aç' : 'Ücretsiz Başla'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Mega Menu: Çözümler */}
        {openMenu === 'solutions' && (
          <div className="hidden lg:grid grid-cols-2 gap-2 p-4 border-t border-white/[0.07] bg-[#090A0F]/95 rounded-b-2xl">
            {SOLUTION_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.title}
                  href={item.href}
                  onClick={() => setOpenMenu(null)}
                  className="flex items-start gap-3 p-3.5 rounded-xl hover:bg-white/[0.04] border border-transparent hover:border-white/[0.07] transition group"
                >
                  <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-blue-400 transition">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{item.desc}</div>
                  </div>
                </a>
              );
            })}
          </div>
        )}

        {/* Mobile Expandable Menu */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/[0.08] p-4 space-y-3 bg-[#090A0F]/95 rounded-b-2xl">
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ['Modüller', '#moduller'],
                ['İş Akışı', '#nasil-calisir'],
                ['Fiyatlandırma', '#fiyatlandirma'],
                ['SSS', '#sss'],
                ['İletişim', '#iletisim']
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-xl bg-white/[0.03] text-zinc-300 hover:text-white font-medium"
                >
                  {label}
                </a>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/[0.07]">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onGoAuth('login');
                }}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Giriş Yap
              </button>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onGoAuth('register');
                }}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 text-xs font-semibold text-white cursor-pointer"
              >
                Ücretsiz Başla
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
