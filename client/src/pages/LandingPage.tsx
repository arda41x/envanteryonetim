import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  Building2,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  KeyRound,
  LayoutDashboard,
  Lock,
  Package,
  Pause,
  Play,
  QrCode,
  Send,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Users,
  Waypoints,
  Wrench
} from 'lucide-react';
import { api } from '../api';
import { useToast } from '../components/Toast';
import { Navbar } from '../components/Navbar';
import { useLang } from '../i18n';
import { getLandingCopy, localizePreviewText } from '../landingTranslations';
import { LegalModal, type LegalDocType } from '../components/LegalModal';
import { SpiderCursorCanvas } from '../components/SpiderCursorCanvas';

type HeroTab = 'overview' | 'assets' | 'assignments' | 'inventory' | 'audits' | 'reports';

const HERO_TABS: Array<{ id: HeroTab; label: string }> = [
  { id: 'overview', label: 'Genel Bakış' },
  { id: 'assets', label: 'Demirbaşlar' },
  { id: 'assignments', label: 'Zimmetler' },
  { id: 'inventory', label: 'Sarf & Stok' },
  { id: 'audits', label: 'Fiziksel Sayım' },
  { id: 'reports', label: 'Amortisman' }
];

const HERO_KPI_SETS: Record<
  HeroTab,
  {
    subTabs: string[];
    kpis: Array<[string, string]>;
    leftTableTitle: string;
    leftRows: Array<[string, string]>;
    rightTableTitle: string;
    rightRows: Array<[string, string]>;
  }
> = {
  overview: {
    subTabs: ['Pano', 'Demirbaşlar', 'Zimmetler', 'Sarf & Stok', 'Sayım', 'Amortisman'],
    kpis: [
      ['Net Defter Değeri', '₺1.266.365'],
      ['Brüt Alım', '₺2.480.400'],
      ['Zimmetli Varlık', '12 Adet'],
      ['Depoda Hazır', '3 Adet'],
      ['Serviste', '2 Cihaz'],
      ['Kritik Stok', '4 Kalem']
    ],
    leftTableTitle: 'Yüksek Değerli Varlıklar',
    leftRows: [
      ['Renault Megane 1.3 TCe', '₺920.000'],
      ['MacBook Pro 16" M3 Max', '₺139.000'],
      ['MacBook Pro 14" M3 Pro', '₺108.500']
    ],
    rightTableTitle: 'Son Zimmet & Hareketler',
    rightRows: [
      ['DMB-2026-001 → Ahmet Yılmaz', 'Onaylı'],
      ['DMB-2026-005 → Mehmet D.', 'Onaylı'],
      ['DMB-2026-015 → Emre Çelik', 'Bekliyor']
    ]
  },
  assets: {
    subTabs: ['Tüm Kayıtlar', 'Bilgisayar & IT', 'Mobil Cihaz', 'Araç & Filo', 'QR Baskı'],
    kpis: [
      ['Toplam Demirbaş', '18 Kayıt'],
      ['Bilgisayar & IT', '9 Adet'],
      ['Mobil & Terminal', '4 Adet'],
      ['Araç & Mobilya', '5 Adet'],
      ['Fatura Arşivi', '%100'],
      ['QR Etiketli', '18 / 18']
    ],
    leftTableTitle: 'Demirbaş Sicil Listesi',
    leftRows: [
      ['DMB-2026-001 · MacBook Pro', 'İstanbul Merkez'],
      ['DMB-2026-005 · iPhone 16 Pro', 'İstanbul Merkez'],
      ['DMB-2026-011 · Renault Megane', 'Ankara Şube']
    ],
    rightTableTitle: 'Garanti & Tedarikçi',
    rightRows: [
      ['ThinkPad X1 Carbon', 'Garanti: 2026-12'],
      ['Epson EB-FH52', 'Serviste'],
      ['Dell PowerEdge T350', 'Servis Kaydı']
    ]
  },
  assignments: {
    subTabs: ['Aktif Zimmetler', 'Onay Bekleyenler', 'PDF Tutanaklar', 'İade Geçmişi'],
    kpis: [
      ['Aktif Zimmet', '12 Kayıt'],
      ['Teslim Onaylı', '11 Adet'],
      ['Onay Bekleyen', '1 Adet'],
      ['İade Edilen', '1 Adet'],
      ['PDF Tutanak', 'Hazır'],
      ['Kullanım Oranı', '%80']
    ],
    leftTableTitle: 'Aktif Zimmet Kayıtları',
    leftRows: [
      ['ZMT-0001 · Ahmet Yılmaz', 'Teslim Onaylı'],
      ['ZMT-0008 · Selin Arslan', 'Teslim Onaylı'],
      ['ZMT-0011 · Emre Çelik', 'Onay Bekliyor']
    ],
    rightTableTitle: 'Departman Dağılımı',
    rightRows: [
      ['Saha Operasyonları', '₺920.000'],
      ['Yazılım Mühendisliği', '₺180.400'],
      ['Finans & Tasarım', '₺249.600']
    ]
  },
  inventory: {
    subTabs: ['Stok Kartları', 'Kritik Seviye', 'Giriş / Çıkış', 'Tedarikçiler'],
    kpis: [
      ['Sarf Kalem', '10 Çeşit'],
      ['Kritik Eşik Altı', '4 Kalem'],
      ['Toplam Stok Değeri', '₺84.570'],
      ['Son 30 Gün Çıkış', '14 İşlem'],
      ['Aktif Tedarikçi', '8 Firma'],
      ['Depo Lokasyonu', '3 Şube']
    ],
    leftTableTitle: 'Kritik Stok Uyarıları',
    leftRows: [
      ['HP 59A Siyah Toner', '2 / 5 Adet'],
      ['Anker USB-C Hub', '3 / 6 Adet'],
      ['Apple 96W Adaptör', '2 / 4 Adet']
    ],
    rightTableTitle: 'Son Stok Hareketleri',
    rightRows: [
      ['A4 Fotokopi Kağıdı', '+40 Paket'],
      ['HP 59A Toner (Finans)', '-3 Adet'],
      ['Anker Hub (Yazılım)', '-4 Adet']
    ]
  },
  audits: {
    subTabs: ['Sayım Oturumları', 'Kamera QR Tara', 'Kargo Sevkiyatları'],
    kpis: [
      ['Aktif Sayım', '2026 Q4'],
      ['Doğrulanan', '10 Varlık'],
      ['Eksik / İnceleme', '2 Varlık'],
      ['Tamamlanma', '%92'],
      ['Yoldaki Kargo', '1 Sevkiyat'],
      ['Teslim Edilen', '1 Sevkiyat']
    ],
    leftTableTitle: 'İstanbul Merkez Q4 Sayım',
    leftRows: [
      ['DMB-2026-001 · QR Okutuldu', 'Doğrulandı'],
      ['DMB-2026-004 · QR Okutuldu', 'Doğrulandı'],
      ['DMB-2026-012 · Masa Kontrol', 'Eksik']
    ],
    rightTableTitle: 'Şube Kargo Takibi',
    rightRows: [
      ['YK-8492014512 · Ankara', 'Yolda'],
      ['MNG-550192837 · İzmir', 'Teslim Edildi']
    ]
  },
  reports: {
    subTabs: ['Amortisman Cetveli', 'TCO Analizi', 'Yazılım Lisansları', 'CSV / JSON'],
    kpis: [
      ['Brüt Portföy', '₺2.480.400'],
      ['Net Defter Değeri', '₺1.266.365'],
      ['Birikmiş Yıpranma', '₺1.214.035'],
      ['Bakım Gideri', '₺34.300'],
      ['Lisans Yıllık', '₺758.900'],
      ['CSV Rapor', 'UTF-8 Hazır']
    ],
    leftTableTitle: 'VUK Amortisman Özeti',
    leftRows: [
      ['Bilgisayar & IT (4 Yıl)', '₺412.800'],
      ['Araç & Filo (5 Yıl)', '₺920.000'],
      ['Ofis Mobilyası (7 Yıl)', '₺16.800']
    ],
    rightTableTitle: 'Yaklaşan Lisanslar',
    rightRows: [
      ['FortiGuard UTM', '₺64.800'],
      ['Slack Pro Workspace', '₺109.200'],
      ['Figma Organization', '₺98.400']
    ]
  }
};

const REFERENCE_COMPANIES = [
  'DOĞRU VARLIK A.Ş.',
  'TEKNOPARK İZMİR',
  'ANADOLU LOJİSTİK',
  'MARMARA ENERJİ',
  'ARİSAT KURUMSAL',
  'BOĞAZİÇİ HOLDİNG'
];

const VALUE_CARDS = [
  {
    icon: Waypoints,
    from: 'E-posta',
    to: 'Akış',
    title: 'Talepler beklemez, ilerler.',
    desc: 'Personelin açtığı donanım, sarf ve arıza talepleri tek onay ile zimmet veya bakım kaydına dönüşür.'
  },
  {
    icon: Boxes,
    from: 'Excel',
    to: 'Tek Merkez',
    title: 'Her bilgi tek yerde, bir kez.',
    desc: 'Seri no, fatura PDF’i, garanti bitişi ve zimmet geçmişi aynı varlık kartında tutulur.'
  },
  {
    icon: FileCheck2,
    from: 'Kâğıt',
    to: 'Dijital Tutanak',
    title: 'Bilgi şirkette kalır.',
    desc: 'Personel işten ayrıldığında üzerindeki tüm demirbaşlar görülür ve tek tıkla topluca iade alınır.'
  },
  {
    icon: QrCode,
    from: 'Sormak',
    to: 'Görmek',
    title: 'Durumu sormayın, görün.',
    desc: 'Hangi cihaz kimde, hangisi serviste veya şube yolunda anlık olarak canlı panelden izleyin.'
  },
  {
    icon: ShieldAlert,
    from: 'Sürpriz',
    to: 'Erken Uyarı',
    title: 'Sorunu büyümeden yakalayın.',
    desc: 'Garanti süresi dolan cihazlar ve kritik eşiğin altına düşen sarf stoklar otomatik uyarı üretir.'
  },
  {
    icon: Calculator,
    from: 'Manuel',
    to: 'Otomatik VUK',
    title: 'Sahadan muhasebeye tek akış.',
    desc: 'QR sayım sonuçları, bakım giderleri ve VUK amortisman cetveli Excel/CSV olarak anında indirilir.'
  }
];

const MODULE_GROUPS = [
  {
    id: 'operasyon',
    label: 'Operasyon',
    count: 2,
    heading: 'Tüm envanterinizi uçtan uca yönetin.',
    items: [
      {
        slug: 'envanter-yonetimi',
        icon: Boxes,
        title: 'Envanter Yönetimi',
        desc: 'Demirbaş sicil kartları, 24’lü A4 QR baskı, fatura PDF arşivi ve sarf stok takibi.'
      },
      {
        slug: 'fiziksel-sayim',
        icon: QrCode,
        title: 'QR Fiziksel Sayım & Kargo',
        desc: 'Kamera ile QR sayım oturumları, şubeler arası transfer ve kargo takip kayıtları.'
      }
    ]
  },
  {
    id: 'ik',
    label: 'İnsan ve Kültür',
    count: 1,
    heading: 'Zimmet ve personel sorumluluğunu netleştirin.',
    items: [
      {
        slug: 'zimmet-tutanagi',
        icon: FileCheck2,
        title: 'Zimmet & Tutanak Yönetimi',
        desc: 'Kurum logolu PDF zimmet tutanağı, dijital personel onayı ve işten çıkışta toplu iade.'
      }
    ]
  },
  {
    id: 'finans',
    label: 'Finans ve Muhasebe',
    count: 1,
    heading: 'Maliyet ve amortismanı otomatik hesaplayın.',
    items: [
      {
        slug: 'vuk-amortisman',
        icon: Calculator,
        title: 'VUK Amortisman & TCO',
        desc: 'Net defter değeri, bakım giderleri dahil TCO analizi ve Excel/CSV cetvel çıktısı.'
      }
    ]
  },
  {
    id: 'guvenlik',
    label: 'Hukuk ve Güvenlik',
    count: 2,
    heading: 'Kurumsal verilerinizi koruma altına alın.',
    items: [
      {
        slug: 'envanter-yonetimi',
        icon: ShieldCheck,
        title: '2FA E-Posta Doğrulama & Rol',
        desc: '6 haneli tek kullanımlık e-posta doğrulama kodu, Yönetici/Personel rolleri ve denetim izi.'
      },
      {
        slug: 'vuk-amortisman',
        icon: Truck,
        title: 'Bulut Yedek & Şube Yetkisi',
        desc: 'Kalıcı Turso Cloud veritabanı, tek tıkla JSON yedekleme ve şube bazlı filtreleme.'
      }
    ]
  }
];

const FAQ_GROUPS = [
  {
    id: 'genel',
    label: 'Genel',
    items: [
      {
        q: 'VarlıkPro hangi şirketler için uygundur?',
        a: 'Çok şubeli KOBİ’lerden büyük ölçekli kurumlara kadar bilgisayar, araç, mobilya, el terminali ve ofis sarf malzemesi yöneten tüm ekipler için uygundur.'
      },
      {
        q: 'Demirbaş ile Sarf Malzeme arasındaki fark nedir?',
        a: 'Demirbaşlar seri numaralı, zimmetlenen ve amortismana tabi sabit varlıklardır. Sarf malzemeler ise adet/kutu bazında kritik stok eşiği takip edilen tüketim kalemleridir.'
      },
      {
        q: 'Verilerimiz bulutta kalıcı olarak saklanıyor mu?',
        a: 'Evet. Tüm kullanıcı hesapları, demirbaşlar, zimmetler ve sistem ayarları bulut veritabanında kalıcı olarak saklanır; ayrıca dilediğiniz an JSON tam yedeği indirebilirsiniz.'
      }
    ]
  },
  {
    id: 'surecler',
    label: 'Süreçler',
    items: [
      {
        q: 'QR kodları telefon veya laptop kamerasıyla okutabilir miyiz?',
        a: 'Evet. Sistem her demirbaş için QR etiketi üretir ve 24’lü A4 baskı sayfası hazırlar. Sayım ekranındaki QR Tarayıcı ile doğrudan kameradan okutabilirsiniz.'
      },
      {
        q: 'İşten ayrılan personelin zimmetleri nasıl iade alınıyor?',
        a: 'Personel sayfasındaki İşten Çıkış işlemiyle personelin üzerindeki tüm aktif demirbaşlar tek tıkla depoya iade alınır.'
      }
    ]
  },
  {
    id: 'guvenlik',
    label: 'Güvenlik & Veri',
    items: [
      {
        q: 'Giriş ve kayıt işlemleri nasıl korunuyor?',
        a: 'Tüm giriş, yeni hesap kaydı ve şifre sıfırlama işlemleri kayıtlı e-posta adresine gönderilen 6 haneli tek kullanımlık doğrulama kodu (OTP) ile korunur.'
      },
      {
        q: 'Aynı e-posta ile ikinci hesap açılabilir mi?',
        a: 'Hayır. Her e-posta adresi sistemde benzersizdir ve aynı e-posta ile mükerrer kayıt engellenir.'
      }
    ]
  }
];

import type { AuthUser } from '../types';

export function LandingPage({
  demoEnabled = true,
  loggedInUser = null,
  onGoPanel,
  onGoAuth,
  onEnterDemo,
  onOpenModule
}: {
  demoEnabled?: boolean;
  loggedInUser?: AuthUser | null;
  onGoPanel?: () => void;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
  onOpenModule?: (slug: string) => void;
}) {
  const { lang, t } = useLang();
  const copy = getLandingCopy(lang);
  const { notify } = useToast();
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [heroTab, setHeroTab] = useState<HeroTab>('overview');
  const [heroPaused, setHeroPaused] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState('operasyon');
  const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);
  const [faqGroupId, setFaqGroupId] = useState('genel');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [kvkkAccepted, setKvkkAccepted] = useState(true);
  const heroRef = useRef<HTMLElement>(null);
  const [contact, setContact] = useState({ full_name: '', company: '', email: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (heroPaused) return;
    const t = setInterval(() => {
      setHeroTab((prev) => {
        const idx = HERO_TABS.findIndex((x) => x.id === prev);
        return HERO_TABS[(idx + 1) % HERO_TABS.length].id;
      });
    }, 5200);
    return () => clearInterval(t);
  }, [heroPaused]);

  async function handleContact(e: React.FormEvent) {
    e.preventDefault();
    if (!kvkkAccepted) {
      notify('error', 'Onay gerekli', 'Lütfen KVKK Aydınlatma Metni onayını işaretleyin.');
      return;
    }
    setSending(true);
    try {
      await api.submitContact(contact);
      setContact({ full_name: '', company: '', email: '', message: '' });
      notify('success', 'Talebiniz alındı', 'Kurumsal ekibimiz en kısa sürede sizinle iletişime geçecektir.');
    } catch (err) {
      notify('error', 'Gönderilemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setSending(false);
    }
  }

  const previewData = HERO_KPI_SETS[heroTab];
  const localizedKpiSet = copy.kpiSets[heroTab];
  const displayedGroupId = hoveredGroupId ?? activeGroupId;
  const activeGroup = copy.moduleGroups.find((g) => g.id === displayedGroupId) || copy.moduleGroups[0];
  const originalGroup = MODULE_GROUPS.find((g) => g.id === activeGroup.id) || MODULE_GROUPS[0];
  const activeFaqGroup = copy.faqGroups.find((g) => g.id === faqGroupId) || copy.faqGroups[0];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0F1419] text-zinc-900 dark:text-zinc-100">
      <Navbar
        demoEnabled={demoEnabled}
        loggedInUser={loggedInUser}
        onGoPanel={onGoPanel}
        onGoAuth={onGoAuth}
        onEnterDemo={onEnterDemo}
      />

      {/* 1. KOLEKTO PASTEL HERO (40% Left Copy + 60% Rich Dark App Showcase + Reference Logos) */}
      <section
        ref={heroRef}
        id="hero"
        className="relative overflow-hidden pt-12 pb-10 px-5 sm:px-8 border-b border-zinc-200/80 dark:border-white/10 bg-gradient-to-br from-[#ECFDF5] via-white to-[#F0F9FF] dark:from-[#0F1419] dark:via-[#0F1419] dark:to-[#131C22]"
      >
        <SpiderCursorCanvas containerRef={heroRef} />
        {/* Ambient Animated Grid & Drifting Glow Orbs */}
        <div className="pointer-events-none absolute inset-0 hero-grid-bg opacity-70 dark:opacity-35" />
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl animate-blob-drift opacity-55 dark:opacity-75"
          style={{ backgroundColor: 'var(--vp-accent-soft)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 w-[28rem] h-[28rem] rounded-full blur-3xl animate-blob-drift opacity-45 dark:opacity-60"
          style={{ backgroundColor: 'var(--vp-accent-soft)', animationDelay: '4s' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left ~40% */}
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] dark:text-[#34D399]">
              {t.heroBadge}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[52px] font-normal tracking-tight leading-[1.08] text-zinc-950 dark:text-white">
              {t.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-5 py-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition shadow-xs cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>{t.requestDemo}</span>
              </button>
              <button
                type="button"
                onClick={
                  loggedInUser && onGoPanel
                    ? onGoPanel
                    : demoEnabled
                      ? onEnterDemo
                      : () => document.getElementById('modules')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="px-5 py-3 rounded-lg bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.12] text-zinc-900 dark:text-white border border-zinc-300 dark:border-white/15 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
              >
                <span>
                  {loggedInUser && onGoPanel
                    ? t.backToPanel
                    : demoEnabled
                      ? t.openLiveSystem
                      : t.exploreModules}
                </span>
                <ArrowRight className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
              </button>
            </div>

            <div className="pt-1 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#059669]" /> {t.featOtp}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#059669]" /> {t.featQr}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#059669]" /> {t.featCloud}
              </span>
            </div>
          </div>

          {/* Right ~60%: Pill Tabs + Full Rich Dark UI Mockup */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 min-w-0">
                {HERO_TABS.map((tab) => {
                  const active = heroTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setHeroTab(tab.id);
                        setHeroPaused(true);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#059669] text-white shadow-xs'
                          : 'bg-white/90 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-white/15 hover:border-[#059669]/50'
                      }`}
                    >
                      {copy.heroTabs[tab.id]}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => document.getElementById('modules')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-2 py-1 text-[11px] font-semibold text-[#059669] hover:underline cursor-pointer"
                >
                  {copy.heroMore}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setHeroPaused((p) => !p)}
                title={heroPaused ? 'Otomatik geçişi başlat' : 'Duraklat'}
                className="p-1.5 rounded-full bg-white dark:bg-white/[0.06] border border-zinc-200 dark:border-white/15 text-zinc-500 dark:text-zinc-300 hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer shrink-0"
              >
                {heroPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
            </div>

            {/* Rich Dark Application Showcase Frame + Floating Animated Badges */}
            <div className="relative">
              {/* Floating Animated QR Scan Pill */}
              <div className="hidden xl:flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/95 dark:bg-[#161C24]/95 backdrop-blur-md border border-emerald-200/80 dark:border-[#34D399]/30 shadow-xl absolute -bottom-4 right-4 z-20 animate-float-slow">
                <div className="relative w-7 h-7 rounded-lg bg-[#059669]/15 text-[#059669] dark:text-[#34D399] flex items-center justify-center overflow-hidden">
                  <QrCode className="w-4 h-4" />
                  <span className="absolute inset-x-0 top-0 h-0.5 bg-[#34D399] animate-scan-laser" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-zinc-900 dark:text-white leading-tight">QR Sayım · %92</div>
                  <div className="text-[9px] text-emerald-600 dark:text-[#34D399] font-mono">DMB-2026-001 ✓</div>
                </div>
              </div>

              {/* Floating Animated Cloud & Signature Pill */}
              <div className="hidden xl:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/95 dark:bg-[#161C24]/95 backdrop-blur-md border border-zinc-200/80 dark:border-white/15 shadow-xl absolute -bottom-4 -left-4 z-20 animate-float-reverse">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#059669]" />
                </span>
                <span className="text-[10px] font-semibold text-zinc-800 dark:text-zinc-200">
                  ZMT-0011 · Dijital İmza Onaylı
                </span>
              </div>

            <div className="relative rounded-2xl bg-[#0F1419] border border-white/10 shadow-2xl overflow-hidden text-white flex ring-1 ring-emerald-500/20">
              {/* Mini Dark Icon Rail */}
              <div className="hidden sm:flex w-11 bg-[#0A0E12] border-r border-white/10 py-3 flex-col items-center justify-between shrink-0">
                <div className="space-y-2.5 flex flex-col items-center">
                  <span className="w-6 h-6 rounded-md bg-white text-zinc-950 font-extrabold text-[11px] flex items-center justify-center shadow-xs">
                    V
                  </span>
                  {[LayoutDashboard, Package, FileCheck2, Boxes, QrCode, Calculator, Wrench].map((Icon, idx) => {
                    const activeIcon = idx === HERO_TABS.findIndex((x) => x.id === heroTab);
                    return (
                      <span
                        key={idx}
                        className={`w-6 h-6 rounded-md flex items-center justify-center ${
                          activeIcon ? 'bg-[#059669]/25 text-[#34D399]' : 'text-zinc-500'
                        }`}
                        style={
                          activeIcon
                            ? { backgroundColor: 'var(--vp-accent-soft)', color: 'var(--vp-accent-light)' }
                            : undefined
                        }
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                    );
                  })}
                </div>
                <span className="w-6 h-6 rounded-full bg-white/10 text-[9px] font-bold flex items-center justify-center text-zinc-300">
                  AK
                </span>
              </div>

              {/* Main Dark Showcase Content */}
              <div className="flex-1 p-4 space-y-3 min-w-0">
                {/* Top bar + Sub-tabs */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">
                      {copy.heroTabs[heroTab]}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 inline-flex items-center gap-1.5">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                      </span>
                      {copy.heroLive}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Bell className="w-3.5 h-3.5" />
                    <button
                      type="button"
                      onClick={demoEnabled ? onEnterDemo : () => onGoAuth('login')}
                      className="text-[10px] font-semibold px-2.5 py-1 rounded bg-[#059669] text-white hover:bg-[#047857] cursor-pointer"
                    >
                      {demoEnabled ? copy.heroOpenPanel : copy.heroLogin}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  {localizedKpiSet.subTabs.map((st, idx) => (
                    <span
                      key={st}
                      className={`px-2 py-0.5 rounded ${
                        idx === 0
                          ? 'bg-white/10 text-white font-semibold'
                          : 'text-zinc-400'
                      }`}
                    >
                      {st}
                    </span>
                  ))}
                </div>

                {/* 6 KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {previewData.kpis.map(([, val], idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-white/[0.04] border border-white/[0.08]"
                    >
                      <div className="text-[9px] text-zinc-400 truncate">{localizedKpiSet.kpiLabels[idx]}</div>
                      <div className="text-[11px] font-bold text-white mt-0.5 tabular-nums truncate">
                        {localizePreviewText(val, lang)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 2 Mini Side-by-Side Charts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-zinc-200">{copy.chart1Title}</span>
                      <span className="font-mono text-zinc-400">TRY</span>
                    </div>
                    <div key={`bars-${heroTab}`} className="h-14 flex items-end gap-1.5 pt-2">
                      {[38, 62, 48, 84, 54, 92, 68, 76].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col justify-end h-full gap-0.5">
                          <div
                            className="w-full rounded-t animate-bar-rise"
                            style={{
                              height: `${h}%`,
                              animationDelay: `${i * 60}ms`,
                              background: 'linear-gradient(to top, var(--vp-accent), var(--vp-accent-light))',
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-zinc-200">{copy.chart2Title}</span>
                      <span className="font-mono text-[#34D399]">{lang === 'tr' || lang === 'az' ? '%80' : '80%'}</span>
                    </div>
                    <svg key={`line-${heroTab}`} viewBox="0 0 180 48" className="w-full h-14 overflow-visible">
                      <polyline
                        fill="none"
                        stroke="var(--vp-accent)"
                        strokeWidth="2"
                        className="animate-draw-stroke"
                        points="0,38 25,30 50,33 75,18 100,22 125,12 150,15 178,6"
                      />
                      <polyline
                        fill="none"
                        stroke="var(--vp-accent-light)"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        points="0,42 25,39 50,36 75,32 100,29 125,25 150,21 178,18"
                      />
                    </svg>
                  </div>
                </div>

                {/* 2 Mini Side-by-Side Tables */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1.5">
                    <div className="text-[10px] font-semibold text-zinc-300">{localizedKpiSet.leftTableTitle}</div>
                    {previewData.leftRows.map(([k, v]) => (
                      <div key={k} className="flex justify-between text-[10px] text-zinc-400">
                        <span className="truncate pr-2 text-zinc-200">{localizePreviewText(k, lang)}</span>
                        <span className="font-mono text-zinc-300 shrink-0">{localizePreviewText(v, lang)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1.5">
                    <div className="text-[10px] font-semibold text-zinc-300">{localizedKpiSet.rightTableTitle}</div>
                    {previewData.rightRows.map(([k, v]) => (
                      <div key={k} className="flex justify-between text-[10px] text-zinc-400">
                        <span className="truncate pr-2 text-zinc-200">{localizePreviewText(k, lang)}</span>
                        <span className="font-mono text-[#34D399] shrink-0">{localizePreviewText(v, lang)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>

        {/* Monochrome Reference Strip at bottom of #hero */}
        <div
          className="max-w-7xl mx-auto mt-10 pt-6 border-t border-zinc-200/70 dark:border-white/10 overflow-hidden"
          style={{
            maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)'
          }}
        >
          <div className="flex w-max items-center gap-10 sm:gap-16 px-4 text-xs sm:text-sm font-bold tracking-wider text-zinc-400 animate-marquee">
            {[...REFERENCE_COMPANIES, ...REFERENCE_COMPANIES].map((c, idx) => (
              <span key={`${c}-${idx}`} className="whitespace-nowrap opacity-80 hover:opacity-100 transition-opacity">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. NE SUNUYORUZ — LIGHT / DARK ADAPTIVE SECTION */}
      <section id="platform" className="py-16 sm:py-20 px-5 sm:px-8 bg-zinc-50 dark:bg-[#0F1419] text-zinc-900 dark:text-white border-b border-zinc-200/80 dark:border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl mb-10 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] dark:text-[#34D399]">
              {t.offerEyebrow}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-white">
              {t.offerTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {VALUE_CARDS.map((card, idx) => {
              const Icon = card.icon;
              const loc = copy.valueCards[idx] || card;
              return (
                <div
                  key={card.title}
                  className="group relative overflow-hidden p-6 rounded-2xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 hover:border-[#059669]/70 hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300 space-y-3 shadow-xs dark:shadow-none"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#059669] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 rounded-lg bg-[#ECFDF5] dark:bg-[#059669]/15 border border-emerald-200 dark:border-[#059669]/30 text-[#059669] dark:text-[#34D399] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="text-[11px] font-semibold flex items-center gap-1.5">
                      <span className="line-through text-zinc-400 dark:text-zinc-500">{loc.from}</span>
                      <span className="text-zinc-400 dark:text-zinc-500">→</span>
                      <span className="text-[#059669] dark:text-[#34D399]">{loc.to}</span>
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-white">{loc.title}</h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed pr-6">{loc.desc}</p>
                  <Icon className="pointer-events-none absolute -bottom-3 -right-3 w-20 h-20 text-zinc-900/[0.04] dark:text-white/[0.04] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. MODÜLLER — WHITE SECTION WITH BLUSH #ECFDF5 2-COL CARDS + ARROW-UP-RIGHT */}
      <section id="modules" className="py-16 sm:py-20 px-5 sm:px-8 bg-white dark:bg-[#0F1419]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl mb-10 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] dark:text-[#34D399]">
              {t.modulesEyebrow}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-white">
              {t.modulesTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div
              className="lg:col-span-4 space-y-2"
              onMouseLeave={() => setHoveredGroupId(null)}
            >
              {copy.moduleGroups.map((g) => {
                const active = g.id === displayedGroupId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onMouseEnter={() => setHoveredGroupId(g.id)}
                    onClick={() => setActiveGroupId(g.id)}
                    className={`w-full px-4 py-3.5 rounded-xl border text-left flex items-center justify-between transition-all duration-200 cursor-pointer ${
                      active
                        ? 'bg-[#059669] text-white border-[#059669] shadow-md shadow-emerald-600/20 translate-x-1'
                        : 'bg-zinc-50 dark:bg-[#161C24] text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-white/10 hover:bg-[#ECFDF5] dark:hover:bg-white/[0.06] hover:translate-x-0.5'
                    }`}
                  >
                    <span className="text-sm font-semibold">{g.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-white dark:bg-white/10 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-white/10'
                      }`}
                    >
                      {g.items.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-2xl bg-[#ECFDF5] dark:bg-[#161C24] border border-emerald-200/70 dark:border-white/10 p-6 sm:p-8 space-y-5">
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white">
                {activeGroup.heading}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeGroup.items.map((item, idx) => {
                  const Icon = (originalGroup.items[idx] || originalGroup.items[0]).icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => {
                        if (onOpenModule) onOpenModule(item.slug);
                        else if (demoEnabled) onEnterDemo();
                      }}
                      className="text-left p-5 rounded-xl bg-white dark:bg-[#0F1419] border border-emerald-200/80 dark:border-white/10 hover:border-[#059669] hover:-translate-y-1 hover:shadow-xl transition-all duration-300 space-y-2.5 cursor-pointer group relative overflow-hidden"
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#059669] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-[#059669] dark:group-hover:text-[#34D399] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 absolute top-4 right-4 transition" />
                      <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#059669] dark:text-[#34D399] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="text-sm font-semibold text-zinc-950 dark:text-white group-hover:text-[#059669] dark:group-hover:text-[#34D399] pr-5">
                        {item.title}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SIKÇA SORULAN SORULAR — LIGHT / DARK ADAPTIVE SECTION */}
      <section id="faq" className="py-16 sm:py-20 px-5 sm:px-8 bg-zinc-50 dark:bg-[#0F1419] text-zinc-900 dark:text-white border-y border-zinc-200/80 dark:border-white/10">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] dark:text-[#34D399]">
              {copy.faqEyebrow}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-zinc-950 dark:text-white">
              {copy.faqTitle}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {copy.faqGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setFaqGroupId(g.id);
                  setOpenFaq(0);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  faqGroupId === g.id
                    ? 'bg-[#059669] text-white'
                    : 'bg-white dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.12]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {activeFaqGroup.items.map((item, i) => (
              <div
                key={item.q}
                className="rounded-xl border border-zinc-200 dark:border-white/10 hover:border-[#059669]/50 bg-white dark:bg-[#161C24] overflow-hidden shadow-xs dark:shadow-none transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-zinc-950 dark:text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition ${
                      openFaq === i ? 'rotate-180 text-[#34D399]' : ''
                    }`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-zinc-100 dark:border-white/10 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BİZE ULAŞIN — WHITE SECTION */}
      <section id="contact" className="py-16 sm:py-20 px-5 sm:px-8 bg-white dark:bg-[#0F1419]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#059669] dark:text-[#34D399]">
              {copy.contactEyebrow}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-zinc-950 dark:text-white">
              {copy.contactTitle}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {copy.contactSubtitle}
            </p>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleContact}
              className="rounded-2xl bg-[#ECFDF5] dark:bg-[#161C24] border border-emerald-200/70 dark:border-white/10 p-6 sm:p-8 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <input
                  required
                  value={contact.full_name}
                  onChange={(e) => setContact({ ...contact, full_name: e.target.value })}
                  placeholder={copy.contactFullName}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0F1419] border border-zinc-300 dark:border-white/15 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#059669]"
                />
                <input
                  required
                  value={contact.company}
                  onChange={(e) => setContact({ ...contact, company: e.target.value })}
                  placeholder={copy.contactCompany}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0F1419] border border-zinc-300 dark:border-white/15 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#059669]"
                />
              </div>
              <input
                required
                type="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                placeholder={copy.contactEmail}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0F1419] border border-zinc-300 dark:border-white/15 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#059669]"
              />
              <textarea
                rows={3}
                value={contact.message}
                onChange={(e) => setContact({ ...contact, message: e.target.value })}
                placeholder={copy.contactMessage}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0F1419] border border-zinc-300 dark:border-white/15 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#059669]"
              />
              <label className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={kvkkAccepted}
                  onChange={(e) => setKvkkAccepted(e.target.checked)}
                  className="rounded border-zinc-300 accent-[#059669]"
                />
                <span>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('kvkk')}
                    className="underline font-semibold text-zinc-800 dark:text-white cursor-pointer"
                  >
                    {copy.contactKvkkLink}
                  </button>{' '}
                  {copy.contactKvkkText}
                </span>
              </label>
              <button
                disabled={sending}
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? copy.contactSending : copy.contactSubmit}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 6. LIGHT / DARK ADAPTIVE 4-COLUMN FOOTER */}
      <footer className="bg-zinc-50 dark:bg-[#0F1419] text-zinc-600 dark:text-zinc-300 pt-14 pb-10 px-5 sm:px-8 border-t border-zinc-200 dark:border-white/10">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-12 gap-8">
          <div className="col-span-2 md:col-span-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-white text-zinc-950 border border-zinc-200 font-display font-extrabold text-xs flex items-center justify-center shadow-xs">
                V
              </span>
              <span className="font-display font-extrabold text-lg text-zinc-950 dark:text-white">varlıkpro</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-xs">
              {copy.footerDesc}
            </p>
            <div className="text-[11px] text-zinc-400 dark:text-zinc-500">
              © {new Date().getFullYear()} {copy.footerRights}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-950 dark:text-white">{copy.footerPages}</div>
            <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModule?.('envanter-yonetimi')}
                  className="hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
                >
                  {copy.footerAssetMgmt}
                </button>
              </li>
              <li><a href="#modules" className="hover:text-zinc-950 dark:hover:text-white transition">{t.navModules}</a></li>
              <li><a href="#faq" className="hover:text-zinc-950 dark:hover:text-white transition">{t.navFaq}</a></li>
              <li>
                <button type="button" onClick={() => setLegalDoc('kvkk')} className="hover:text-zinc-950 dark:hover:text-white transition cursor-pointer">
                  {copy.footerPrivacy}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalDoc('terms')} className="hover:text-zinc-950 dark:hover:text-white transition cursor-pointer">
                  {copy.footerTerms}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-950 dark:text-white">{copy.footerAccount}</div>
            <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <button type="button" onClick={() => onGoAuth('login')} className="hover:text-zinc-950 dark:hover:text-white transition cursor-pointer">
                  {t.signIn}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onGoAuth('register')} className="hover:text-zinc-950 dark:hover:text-white transition cursor-pointer">
                  {copy.footerCreateAccount}
                </button>
              </li>
              {demoEnabled && (
                <li>
                  <button type="button" onClick={onEnterDemo} className="hover:text-zinc-950 dark:hover:text-white transition cursor-pointer">
                    {t.liveDemo}
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-950 dark:text-white">{copy.footerStandards}</div>
            <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li className="inline-flex items-center gap-1.5"><KeyRound className="w-3.5 h-3.5" /> 2FA OTP</li>
              <li className="flex items-center gap-1.5"><ClipboardCheck className="w-3.5 h-3.5" /> ISO 55001</li>
              <li className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> {copy.footerPrivacy}</li>
              <li className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {copy.footerLocation}</li>
            </ul>
          </div>
        </div>
      </footer>
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
