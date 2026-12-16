import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, X } from 'lucide-react';

interface SpotlightStep {
  target: string;
  title: string;
  description: string;
  placement: 'right' | 'bottom';
  tab?: string;
  adminOnly?: boolean;
}

const ALL_STEPS: SpotlightStep[] = [
  {
    target: 'home-logo',
    title: 'Ana Sayfaya Dönüş',
    description:
      'Sol üstteki beyaz V logosuna tıklayarak istediğin zaman ana web sitesine dönebilirsin.',
    placement: 'right'
  },
  {
    target: 'nav-dashboard',
    title: 'Genel Bakış',
    description:
      'Şirketin toplam varlık değerini, zimmet oranlarını, aylık yatırım grafiklerini ve bekleyen işlemleri tek ekrandan izlersin.',
    placement: 'right',
    tab: 'dashboard'
  },
  {
    target: 'nav-assets',
    title: 'Demirbaşlar',
    description:
      'Bilgisayar, telefon, araç veya ofis mobilyalarını buradan eklersin. Her eklenen demirbaşa otomatik QR etiketi üretilir.',
    placement: 'right',
    tab: 'assets'
  },
  {
    target: 'nav-assignments',
    title: 'Zimmetler',
    description:
      'Depodaki cihazları personele teslim edersin. Personel dijital imza atar ve resmi PDF zimmet tutanağı buradan yazdırılır.',
    placement: 'right',
    tab: 'assignments'
  },
  {
    target: 'nav-inventory',
    title: 'Sarf & Stok',
    description:
      'Toner, kablo, kağıt gibi sarf malzemelerinin stok giriş-çıkışını takip edersin; kritik seviyenin altına düşenler uyarır.',
    placement: 'right',
    tab: 'inventory'
  },
  {
    target: 'nav-licenses',
    title: 'Yazılım Lisansları',
    description:
      'Microsoft 365, Adobe, antivirüs gibi şirket yazılımlarının koltuk sayısını ve yenileme tarihlerini buradan yönetirsin.',
    placement: 'right',
    tab: 'licenses'
  },
  {
    target: 'nav-audits',
    title: 'Fiziksel Sayım',
    description:
      'Şubelerde dönemlik sayım başlatıp QR okutarak hangi demirbaşın yerinde olduğunu, hangisinin kayıp olduğunu tespit edersin.',
    placement: 'right',
    tab: 'audits'
  },
  {
    target: 'nav-shipments',
    title: 'Dağıtım & Kargo',
    description:
      'Şubeler arası veya uzaktan çalışan personele kargolanan cihazların takip numarasını ve teslimat durumunu buradan izlersin.',
    placement: 'right',
    tab: 'shipments'
  },
  {
    target: 'nav-requests',
    title: 'Talepler & Onay',
    description:
      'Personellerin yeni cihaz veya arıza/değişim taleplerini buradan görüp tek tıkla onaylayabilir veya reddedebilirsin.',
    placement: 'right',
    tab: 'requests'
  },
  {
    target: 'nav-maintenance',
    title: 'Bakım & Servis',
    description:
      'Arızalanan veya periyodik bakıma giden cihazların servis kaydını, yetkili firmasını ve tamir maliyetini buradan takip edersin.',
    placement: 'right',
    tab: 'maintenance'
  },
  {
    target: 'nav-calendar',
    title: 'Operasyon Takvimi',
    description:
      'Garanti bitiş tarihleri, yazılım lisansı yenilemeleri ve bakım günleri aylık takvim üzerinde renkli olarak listelenir.',
    placement: 'right',
    tab: 'calendar'
  },
  {
    target: 'nav-employees',
    title: 'Personel',
    description:
      'Şirket çalışanlarını ve departmanlarını buradan eklersin; her personelin üzerinde kaç adet zimmetli cihaz olduğu görünür.',
    placement: 'right',
    tab: 'employees'
  },
  {
    target: 'nav-suppliers',
    title: 'Tedarikçiler',
    description:
      'Cihaz ve sarf malzeme satın alınan firmaların iletişim, vergi no ve anlaşma bilgilerini burada saklarsın.',
    placement: 'right',
    tab: 'suppliers'
  },
  {
    target: 'nav-reports',
    title: 'Amortisman & Rapor',
    description:
      'VUK kurallarına göre yıllık ve birikmiş amortisman değerlerini hesaplar, muhasebe için Excel/CSV çıktısı alırsın.',
    placement: 'right',
    tab: 'reports'
  },
  {
    target: 'nav-logs',
    title: 'Denetim Kaydı',
    description:
      'Sistemde kim, ne zaman, hangi demirbaş veya zimmet üzerinde değişiklik yaptıysa tüm tarihçe burada kayıt altındadır.',
    placement: 'right',
    tab: 'logs'
  },
  {
    target: 'nav-users',
    title: 'Kullanıcılar',
    description:
      'Sisteme giriş yapan hesapların Yönetici / Personel yetkilerini buradan düzenleyebilirsin.',
    placement: 'right',
    tab: 'users',
    adminOnly: true
  },
  {
    target: 'nav-settings',
    title: 'Ayarlar & Şube Ekleme',
    description:
      'Yeni şube, departman ve kategori ekleme, şirket logosu yükleme, tema (Beyaz/Koyu) ve bildirim ayarları buradan yapılır.',
    placement: 'right',
    tab: 'settings'
  },
  {
    target: 'branch-switcher',
    title: 'Şube Seçici',
    description:
      'Üst bardaki bu menüden tüm şubeleri veya tek bir şubeyi seçerek verileri anında filtreleyebilirsin.',
    placement: 'bottom'
  },
  {
    target: 'topbar-tools',
    title: 'Kılavuz, Asistan, QR Tara & Ctrl K',
    description:
      'Bu araçlarla istediğin zaman kılavuzu açabilir, Asistan’a Türkçe soru sorabilir, QR okutabilir veya Ctrl + K ile arama yapabilirsin.',
    placement: 'bottom'
  }
];

export function OnboardingTourModal({
  open,
  isAdmin = false,
  onClose,
  onNavigate
}: {
  open: boolean;
  isAdmin?: boolean;
  onClose: (dontShowAgain: boolean) => void;
  onNavigate: (tab: string) => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const visibleSteps = useMemo(
    () => ALL_STEPS.filter((s) => (s.adminOnly ? isAdmin : true)),
    [isAdmin]
  );

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open]);

  const safeIdx = Math.min(stepIdx, Math.max(0, visibleSteps.length - 1));
  const step = visibleSteps[safeIdx];

  useEffect(() => {
    if (!open || !step) return;

    function measure() {
      const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        setRect(null);
        return;
      }
      setRect(r);
    }

    measure();
    const raf = requestAnimationFrame(measure);
    const t = setTimeout(measure, 160);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, step]);

  if (!open || !step) return null;

  const isFirst = safeIdx === 0;
  const isLast = safeIdx === visibleSteps.length - 1;

  const cardWidth = 340;
  let top = Math.max(20, window.innerHeight / 2 - 110);
  let left = Math.max(16, window.innerWidth / 2 - cardWidth / 2);

  if (rect) {
    if (step.placement === 'right') {
      left = Math.min(window.innerWidth - cardWidth - 16, rect.right + 20);
      top = Math.min(window.innerHeight - 235, Math.max(16, rect.top - 16));
    } else {
      top = Math.min(window.innerHeight - 235, rect.bottom + 16);
      left = Math.min(window.innerWidth - cardWidth - 16, Math.max(16, rect.left - 40));
    }
  }

  return (
    <div className="fixed inset-0 z-[70] pointer-events-auto">
      {!rect && <div className="absolute inset-0 bg-black/75" onClick={() => onClose(true)} />}

      {/* Glowing Spotlight Frame over the Active UI Element */}
      {rect && (
        <div
          className="fixed rounded-xl ring-2 ring-[#34D399] transition-all duration-200 pointer-events-none"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.78), 0 0 24px rgba(52, 211, 153, 0.45)'
          }}
        />
      )}

      {/* Floating Pointer Card */}
      <div
        className="fixed z-[75] w-[340px] max-w-[calc(100vw-32px)] rounded-2xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-visible transition-all duration-200"
        style={{ top, left }}
      >
        {rect && step.placement === 'right' && (
          <div
            className="hidden lg:block absolute -left-2 w-4 h-4 rotate-45 bg-white dark:bg-[#161C24] border-l border-b border-zinc-200 dark:border-white/15"
            style={{ top: Math.max(18, Math.min(180, rect.top - top + rect.height / 2 - 8)) }}
          />
        )}
        {rect && step.placement === 'bottom' && (
          <div
            className="hidden lg:block absolute -top-2 w-4 h-4 rotate-45 bg-[#ECFDF5] dark:bg-[#161C24] border-l border-t border-zinc-200 dark:border-white/15"
            style={{ left: Math.max(20, Math.min(280, rect.left - left + rect.width / 2 - 8)) }}
          />
        )}

        <div className="rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/10 bg-[#ECFDF5]/80 dark:bg-[#059669]/15 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                Adım {safeIdx + 1} / {visibleSteps.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onClose(true)}
              className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
              {step.title}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {step.description}
            </p>
            {step.tab && (
              <button
                type="button"
                onClick={() => {
                  onNavigate(step.tab!);
                  onClose(true);
                }}
                className="text-[11px] font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                Bu Bölümü Aç →
              </button>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-zinc-400">
                {Math.round(((safeIdx + 1) / visibleSteps.length) * 100)}%
              </span>
              {!isLast && (
                <button
                  type="button"
                  onClick={() => onClose(true)}
                  className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white px-2 py-1 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-white/10 transition cursor-pointer"
                >
                  Geç
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-white/[0.06] border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  Geri
                </button>
              )}
              {isLast ? (
                <button
                  type="button"
                  onClick={() => onClose(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#059669] hover:bg-[#047857] text-white cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Bitir
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.min(visibleSteps.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#059669] hover:bg-[#047857] text-white cursor-pointer"
                >
                  İleri
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
