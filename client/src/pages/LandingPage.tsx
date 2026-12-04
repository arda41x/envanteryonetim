import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowRight,
  Boxes,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  Lock,
  Play,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench
} from 'lucide-react';
import { api } from '../api';
import { useToast } from '../components/Toast';
import { Navbar } from '../components/Navbar';
import { LegalModal, type LegalDocType } from '../components/LegalModal';
import { SpotlightCard } from '../components/SpotlightCard';

const LIVE_EVENTS = [
  { tag: 'QR SAYIM', color: 'text-emerald-400', text: 'DMB-2026-001 · İstanbul Merkez 3. Kat doğrulandı' },
  { tag: 'ZİMMET', color: 'text-blue-400', text: 'ZMT-0008 · Resmi zimmet tutanağı PDF oluşturuldu' },
  { tag: 'KRİTİK STOK', color: 'text-rose-400', text: 'SRF-002 · HP 59A Siyah Toner eşik altına düştü (2 adet)' },
  { tag: 'AMORTİSMAN', color: 'text-amber-400', text: '2026 Q4 net defter değeri otomatik güncellendi (₺1.274.914)' }
];

const TRUST_BRANDS = [
  'ATLAS HOLDİNG',
  'ANADOLU LOJİSTİK',
  'MARMARA ENERJİ',
  'BOĞAZİÇİ FİNANS',
  'EGE MEDİKAL',
  'TRUVA TEKNOLOJİ',
  'AKDENİZ LİMAN',
  'YILDIZ SANAYİ'
];

function useCountUp(target: number, durationMs = 1100) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return val;
}

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const WORKFLOW_STEPS = [
  {
    id: 'register',
    step: '01',
    title: 'Fotoğraflı Kayıt & QR Etiket',
    desc: 'Yeni alınan her bilgisayar, telefon, mobilya veya araç; fatura numarası, tedarikçi, garanti bitişi ve ürün fotoğrafıyla saniyeler içinde sisteme işlenir. Otomatik taranabilir QR etiketi basılır.',
    image: '/products/laptop.jpg',
    code: 'DMB-2026-001',
    item: 'MacBook Pro 14" M3 Pro · 36GB / 1TB',
    meta: 'Fatura: FTR-2025-01842 · Garanti: 2027-02-14',
    metricLabel: 'Net Defter Değeri',
    metricVal: '₺59.672'
  },
  {
    id: 'assign',
    step: '02',
    title: 'Zimmet & Resmi PDF Tutanak',
    desc: 'Depodaki müsait demirbaşı seçili personele tek tıkla zimmetleyin. Şirket ünvanı, VKN ve imza alanlarıyla hukuken geçerli Zimmet Teslim Tutanağı anında PDF olarak hazırlanır.',
    image: '/products/mobile.jpg',
    code: 'ZMT-0005',
    item: 'iPhone 16 Pro 256GB → Mehmet Demirtaş',
    meta: 'Finans & Muhasebe · İstanbul Merkez',
    metricLabel: 'Teslim Durumu',
    metricVal: 'İmzalı / Aktif'
  },
  {
    id: 'stock',
    step: '03',
    title: 'Çok Şubeli Sarf & Kritik Stok',
    desc: 'A4 kağıt, toner, kablo ve aksesuarlar için şube bazlı minimum eşik tanımlayın. Depodan çıkış yapıldığında kritik seviyenin altına düşen kalemler anında bildirim merkezine düşer.',
    image: '/products/hardware.svg',
    code: 'SRF-002',
    item: 'HP 59A Orijinal Siyah Toner Kartuşu',
    meta: 'IT Dolabı Raf B2 · Kalan: 2 / Min: 5 Adet',
    metricLabel: 'Uyarı Durumu',
    metricVal: 'Kritik Stok'
  },
  {
    id: 'finance',
    step: '04',
    title: 'VUK Amortisman & Denetim İzi',
    desc: 'Faydalı ömre göre doğrusal amortisman, birikmiş yıpranma yüzdesi ve bakım harcamaları dahil Toplam Sahip Olma Maliyeti (TCO) otomatik hesaplanır; tek tıkla Excel/CSV alınır.',
    image: '/products/car.svg',
    code: 'DMB-2026-011',
    item: 'Renault Megane 1.3 TCe · 34 KZY 412',
    meta: 'Faydalı Ömür: 5 Yıl · Yıllık Amortisman: ₺276.000',
    metricLabel: 'Toplam Maliyet (TCO)',
    metricVal: '₺1.398.600'
  }
];

const FAQS = [
  {
    q: 'Demirbaş ile Sarf Malzeme (Envanter) arasındaki fark nedir?',
    a: 'Demirbaşlar şirketin uzun yıllar kullandığı, seri numaralı, zimmetlenen ve amortismana tabi sabit varlıklarıdır (laptop, monitör, şirket aracı, koltuk). Sarf malzemeler ise kullanıldıkça tükenen, adet/kutu bazında kritik stok takibi yapılan kalemlerdir (toner, kağıt, kablo).'
  },
  {
    q: 'Gerçek QR kodları telefon kamerasıyla okutabilir miyiz?',
    a: 'Evet. VarlıkPro her demirbaş için standart taranabilir QR etiketi üretir. Uygulama içindeki QR Tarayıcı modülüyle kamera üzerinden veya el terminaliyle okutarak saniyeler içinde ilgili demirbaşın kartına ulaşabilirsiniz.'
  },
  {
    q: 'Admin ve Personel yetkileri nasıl ayrılıyor?',
    a: 'Yönetici (Admin) hesapları yeni demirbaş ekleme, silme, zimmet verme, stok güncelleme ve kurum ayarlarını değiştirme yetkisine sahiptir. Personel hesapları varlıkları görüntüleyebilir, kendi zimmetlerini inceleyebilir ve arıza/bakım talebi açabilir.'
  },
  {
    q: 'Mevcut Excel listemizi veya raporlarımızı dışa aktarabilir miyiz?',
    a: 'Tüm demirbaş listesi ve muhasebe uyumlu Amortisman Cetveli UTF-8 BOM destekli Excel/CSV formatında tek tıkla indirilebilir; Zimmet Tutanakları ve QR Etiketleri doğrudan yazdırılabilir veya PDF olarak kaydedilebilir.'
  }
];

export function LandingPage({
  demoEnabled = true,
  onGoAuth,
  onEnterDemo
}: {
  demoEnabled?: boolean;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
}) {
  const { notify } = useToast();
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [workflowPaused, setWorkflowPaused] = useState(false);
  const [eventIdx, setEventIdx] = useState(0);
  const [yearly, setYearly] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contact, setContact] = useState({ full_name: '', company: '', email: '', message: '' });
  const [sending, setSending] = useState(false);

  const animatedBookVal = useCountUp(1274914, 1200);
  const animatedUtil = useCountUp(80, 950);
  const animatedAlerts = useCountUp(11, 850);

  useEffect(() => {
    const t = setInterval(() => {
      setEventIdx((prev) => (prev + 1) % LIVE_EVENTS.length);
    }, 3600);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (workflowPaused) return;
    const t = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 6000);
    return () => clearInterval(t);
  }, [workflowPaused]);

  const currentEvent = LIVE_EVENTS[eventIdx];

  async function handleContact(e: React.FormEvent) {
    e.preventDefault();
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

  const step = WORKFLOW_STEPS[activeStep];

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 relative overflow-x-clip">
      {/* Subtle top-of-page studio hero backdrop image (seamless obsidian blend) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] overflow-hidden">
        <img
          src="/products/laptop.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-[0.26] scale-105 blur-[1px]"
          style={{
            maskImage:
              'radial-gradient(ellipse 75% 70% at 50% 28%, black 15%, transparent 80%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 70% at 50% 28%, black 15%, transparent 80%)'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/45 via-[#050507]/55 to-[#050507]" />
      </div>

      {/* Subtle architectural grid & top radial spotlight */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 80% 50% at 50% 0%, black 40%, transparent 100%)'
        }}
      />
      <div className="pointer-events-none fixed top-[-180px] left-1/2 -translate-x-1/2 w-[900px] h-[460px] rounded-full bg-blue-600/20 blur-[140px]" />

      {/* Floating Architectural Glass Navbar */}
      <Navbar demoEnabled={demoEnabled} onGoAuth={onGoAuth} onEnterDemo={onEnterDemo} />

      {/* HERO SECTION */}
      <section className="relative pt-14 sm:pt-20 pb-16 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-xs text-zinc-300 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>VarlıkPro v3 yayında — Fotoğraflı Varlık Kartları & Kamera QR Sayım</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-extrabold tracking-[-0.035em] leading-[1.05] bg-gradient-to-b from-white via-white to-zinc-400 bg-clip-text text-transparent">
            Şirket varlıklarınızı tek bir
            <br className="hidden sm:block" /> gerçek zamanlı merkezden yönetin.
          </h1>

          <p className="text-sm sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Demirbaş kayıtları, resmi zimmet tutanakları, QR etiketleme, otomatik amortisman ve
            çok şubeli sarf stok takibi. Excel karmaşasını bitiren modern kurumsal varlık işletim
            sistemi.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onGoAuth('register')}
              className="group relative overflow-hidden w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white text-zinc-950 hover:bg-zinc-100 text-sm font-bold transition shadow-xl shadow-white/10 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-blue-400/30 to-transparent animate-shimmer" />
              <span className="relative">Ücretsiz Hesap Oluştur</span>
              <ArrowRight className="w-4 h-4 relative group-hover:translate-x-0.5 transition-transform" />
            </button>
            {demoEnabled ? (
              <button
                onClick={onEnterDemo}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-white border border-white/10 text-sm font-semibold transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current text-blue-400" />
                Canlı Sistemi İncele (Demo)
              </button>
            ) : (
              <button
                onClick={() => onGoAuth('login')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-white border border-white/10 text-sm font-semibold transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Hesabına Giriş Yap
                <ArrowRight className="w-3.5 h-3.5 text-blue-400" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-zinc-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Kredi kartı gerekmez
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> 2 dakikada kurulum
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> VUK uyumlu amortisman & PDF tutanak
            </span>
          </div>
        </div>

        {/* Hero Interactive Product Showcase Browser Window */}
        <div className="max-w-6xl mx-auto mt-14 sm:mt-16">
          <div className="relative rounded-2xl border border-white/12 bg-[#0B0C10]/90 shadow-[0_30px_120px_-20px_rgba(37,99,235,0.28)] overflow-hidden">
            {/* Moving top border light beam */}
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-[1.5px] overflow-hidden">
              <div className="w-48 h-full bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-beam-slide" />
            </div>

            {/* macOS Window Chrome + Live System Ticker */}
            <div className="px-4 py-3 border-b border-white/[0.07] bg-white/[0.02] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              </div>

              <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.07] max-w-xl overflow-hidden">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <div key={eventIdx} className="flex items-center gap-2 text-[11px] truncate animate-ticker">
                  <span className={`font-mono font-bold shrink-0 ${currentEvent.color}`}>
                    {currentEvent.tag}
                  </span>
                  <span className="text-zinc-400 truncate">{currentEvent.text}</span>
                </div>
              </div>

              <button
                onClick={onEnterDemo}
                className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 cursor-pointer shrink-0 inline-flex items-center gap-1"
              >
                <Activity className="w-3 h-3" />
                Canlı Aç →
              </button>
            </div>

            {/* Inside Hero Product Preview */}
            <div className="p-5 sm:p-7 space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  ['Net Defter Değeri', `₺${animatedBookVal.toLocaleString('tr-TR')}`, '18 Aktif Varlık', 'text-white'],
                  ['Zimmet Kullanımı', `%${animatedUtil}`, '12 Personelde Aktif', 'text-emerald-400'],
                  ['Aktif Servis', '2 Cihaz', '₺34.300 Yıllık Bakım', 'text-amber-400'],
                  ['Canlı Uyarılar', `${animatedAlerts} Bildirim`, '4 Stok · 5 Garanti', 'text-rose-400']
                ].map(([label, val, sub, color]) => (
                  <div
                    key={label}
                    className="p-4 rounded-xl bg-white/[0.025] hover:bg-white/[0.04] border border-white/[0.07] hover:border-white/[0.14] transition text-left"
                  >
                    <div className="text-[11px] text-zinc-500 font-medium">{label}</div>
                    <div className={`text-xl sm:text-2xl font-extrabold mt-1 tabular-nums ${color}`}>
                      {val}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-1">{sub}</div>
                  </div>
                ))}
              </div>

              {/* Real Studio Product Cards Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    img: '/products/laptop.jpg',
                    code: 'DMB-2026-001',
                    name: 'MacBook Pro 14" M3 Pro',
                    owner: 'Ahmet Yılmaz · Yazılım',
                    price: '₺108.500',
                    status: 'Zimmetli',
                    statusColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                  },
                  {
                    img: '/products/monitor.svg',
                    code: 'DMB-2026-002',
                    name: 'Dell UltraSharp 27" 4K',
                    owner: 'İstanbul Merkez · 3. Kat',
                    price: '₺26.900',
                    status: 'Zimmetli',
                    statusColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                  },
                  {
                    img: '/products/mobile.jpg',
                    code: 'DMB-2026-005',
                    name: 'iPhone 16 Pro 256GB',
                    owner: 'Mehmet Demirtaş · Finans',
                    price: '₺84.900',
                    status: 'Zimmetli',
                    statusColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                  },
                  {
                    img: '/products/chair.jpg',
                    code: 'DMB-2026-007',
                    name: 'Nurus Me Too Pro Koltuk',
                    owner: 'İstanbul Merkez · 2. Kat',
                    price: '₺21.500',
                    status: 'Aktif',
                    statusColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  }
                ].map((card) => (
                  <div
                    key={card.code}
                    onClick={onEnterDemo}
                    className="group rounded-xl border border-white/[0.08] bg-[#090A0E] hover:border-blue-500/40 transition overflow-hidden cursor-pointer text-left"
                  >
                    <div className="h-36 bg-[#0B0C10] relative overflow-hidden flex items-center justify-center">
                      <img
                        src={card.img}
                        alt={card.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <span
                        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border backdrop-blur-md ${card.statusColor}`}
                      >
                        {card.status}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <div className="font-mono text-[10px] font-bold text-blue-400">{card.code}</div>
                      <div className="text-xs font-bold text-white mt-0.5 truncate">{card.name}</div>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/[0.06] text-[11px]">
                        <span className="text-zinc-500 truncate">{card.owner}</span>
                        <span className="font-bold text-zinc-200 tabular-nums shrink-0 ml-2">
                          {card.price}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF — Infinite Smooth Marquee */}
      <section className="py-12 border-y border-white/[0.06] bg-white/[0.01] overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-6">
            Türkiye'nin öncü teknoloji, lojistik ve finans ekipleri tarafından tercih ediliyor
          </p>
        </div>
        <div
          className="relative max-w-6xl mx-auto overflow-hidden"
          style={{
            maskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)'
          }}
        >
          <div className="flex w-max gap-14 animate-marquee text-zinc-500 font-display font-bold text-base sm:text-lg tracking-tight">
            {[...TRUST_BRANDS, ...TRUST_BRANDS].map((brand, idx) => (
              <span key={`${brand}-${idx}`} className="hover:text-zinc-200 transition whitespace-nowrap">
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* BENTO GRID MODULES */}
      <section id="moduller" className="py-24 px-5 sm:px-8 max-w-7xl mx-auto">
        <Reveal>
          <div className="max-w-2xl mb-14">
            <div className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-3">
              Kurumsal Modüller
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Donanımdan sarf malzemeye, uçtan uca kontrol.
            </h2>
            <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
              Bilgi İşlem, İdari İşler ve Finans ekiplerinin aynı gerçek zamanlı veri kaynağında
              çalışması için tasarlandı.
            </p>
          </div>
        </Reveal>

        <Reveal>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {/* Card 1 - Wide with live animated QR scan laser */}
            <SpotlightCard className="md:col-span-4 rounded-2xl border border-white/[0.08] hover:border-blue-500/35 bg-[#0B0C10] p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 mb-6">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <h3 className="text-lg font-bold text-white">QR Etiketleme & Kamera ile Sayım</h3>
                  <p className="text-xs text-zinc-400 mt-1.5 max-w-md leading-relaxed">
                    Her demirbaş için taranabilir karekod etiketi oluşturun. Telefon veya laptop
                    kamerasıyla kodu okutarak saniyeler içinde ürün geçmişini, zimmetlisini ve garanti
                    durumunu görüntüleyin.
                  </p>
                </div>

                {/* Live animated QR Scanner Reticle */}
                <div className="relative w-24 h-24 rounded-xl bg-[#07080C] border border-white/10 p-3 flex items-center justify-center shrink-0 overflow-hidden">
                  <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-blue-400 rounded-tl-sm" />
                  <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-blue-400 rounded-tr-sm" />
                  <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-blue-400 rounded-bl-sm" />
                  <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-blue-400 rounded-br-sm" />
                  <QrCode className="w-12 h-12 text-zinc-500" />
                  <div className="absolute inset-x-2 top-3 h-0.5 bg-blue-400 shadow-[0_0_12px_2px_rgba(96,165,250,0.9)] animate-scan-laser" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  ['Anlık Kamera Tarama', 'BarcodeDetector API'],
                  ['Toplu Etiket Baskı', '50×25mm Termal Uyum'],
                  ['Seri No Doğrulama', 'Çift Kayıt Koruması']
                ].map(([t, s]) => (
                  <div key={t} className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">
                    <div className="text-xs font-semibold text-zinc-200">{t}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5 font-mono">{s}</div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Card 2 */}
            <SpotlightCard className="md:col-span-2 rounded-2xl border border-white/[0.08] hover:border-emerald-500/35 bg-[#0B0C10] p-6">
              <div>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
                  <FileCheck2 className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Resmi Zimmet Tutanağı</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                  Tek tıkla şirket ünvanı, VKN, seri no ve çift imza alanlı resmi teslim belgesi
                  oluşturup PDF olarak yazdırın.
                </p>
              </div>
              <div className="mt-5 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] font-mono text-[11px] text-zinc-400 space-y-1">
                <div className="text-white font-semibold">BELGE: ZMT-0008</div>
                <div>Teslim: Selin Arslan · Ankara</div>
                <div className="text-emerald-400">● İmzalandı & Arşivlendi</div>
              </div>
            </SpotlightCard>

            {/* Card 3 */}
            <SpotlightCard className="md:col-span-2 rounded-2xl border border-white/[0.08] hover:border-amber-500/35 bg-[#0B0C10] p-6">
              <div>
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                  <Calculator className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Otomatik Amortisman & TCO</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                  Faydalı ömür bazlı net defter değeri, birikmiş yıpranma ve bakım giderleriyle
                  gerçek maliyet analizi.
                </p>
              </div>
              <div className="mt-5 space-y-1.5">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="text-zinc-400">Net Defter Değeri</span>
                  <span className="text-white font-bold">₺1.274.914</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div className="h-full w-[54%] bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full" />
                </div>
              </div>
            </SpotlightCard>

            {/* Card 4 */}
            <SpotlightCard className="md:col-span-2 rounded-2xl border border-white/[0.08] hover:border-rose-500/35 bg-[#0B0C10] p-6">
              <div>
                <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
                  <Boxes className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Kritik Sarf Stok Uyarısı</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                  Toner, kağıt ve kablolar kritik eşiğin altına düştüğünde otomatik uyarı ve hareket
                  geçmişi.
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs">
                <span className="text-rose-200 font-medium">HP 59A Toner</span>
                <span className="font-mono font-bold text-rose-400">2 / 5 Adet</span>
              </div>
            </SpotlightCard>

            {/* Card 5 */}
            <SpotlightCard className="md:col-span-2 rounded-2xl border border-white/[0.08] hover:border-violet-500/35 bg-[#0B0C10] p-6">
              <div>
                <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Rol Bazlı Yetki & 2FA</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                  6 haneli e-posta doğrulama kodu, Admin/Personel yetkileri ve eksiksiz denetim izi
                  ile tam güvenlik.
                </p>
              </div>
              <div className="mt-5 flex items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-md bg-blue-500/15 text-blue-300 font-semibold">
                  Admin · Tam Yetki
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/[0.06] text-zinc-300 font-semibold">
                  Personel · OTP
                </span>
              </div>
            </SpotlightCard>
          </div>
        </Reveal>
      </section>

      {/* INTERACTIVE WORKFLOW SHOWCASE */}
      <section id="nasil-calisir" className="py-20 px-5 sm:px-8 border-y border-white/[0.06] bg-white/[0.012]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-3">
              İş Akışı
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              4 adımda kusursuz varlık döngüsü.
            </h2>
          </div>

          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            onMouseEnter={() => setWorkflowPaused(true)}
            onMouseLeave={() => setWorkflowPaused(false)}
          >
            <div className="lg:col-span-5 space-y-2.5">
              {WORKFLOW_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveStep(idx);
                    setWorkflowPaused(true);
                  }}
                  className={`relative overflow-hidden w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                    activeStep === idx
                      ? 'bg-white/[0.05] border-blue-500/50 shadow-lg shadow-blue-950/30'
                      : 'bg-transparent border-white/[0.06] hover:bg-white/[0.025]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-xs font-bold ${
                        activeStep === idx ? 'text-blue-400' : 'text-zinc-600'
                      }`}
                    >
                      {s.step}
                    </span>
                    <span className="text-sm font-bold text-white">{s.title}</span>
                  </div>
                  {activeStep === idx && (
                    <>
                      <p className="text-xs text-zinc-400 mt-2 pl-7 leading-relaxed">{s.desc}</p>
                      {!workflowPaused && (
                        <div className="absolute bottom-0 inset-x-0 h-[2px] bg-white/[0.05]">
                          <div
                            key={activeStep}
                            className="h-full bg-blue-500 animate-step-progress"
                          />
                        </div>
                      )}
                    </>
                  )}
                </button>
              ))}
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-white/10 bg-[#0B0C10] overflow-hidden shadow-2xl">
                <div className="h-64 sm:h-72 bg-[#090A0E] relative overflow-hidden">
                  <img
                    src={step.image}
                    alt={step.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 font-mono text-xs font-bold text-blue-400">
                    {step.code}
                  </div>
                </div>
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-bold text-white">{step.item}</div>
                    <div className="text-xs text-zinc-400 mt-1">{step.meta}</div>
                  </div>
                  <div className="sm:text-right shrink-0 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      {step.metricLabel}
                    </div>
                    <div className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                      {step.metricVal}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="fiyatlandirma" className="py-24 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-3">
            Şeffaf Fiyatlandırma
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Ekibinizle birlikte büyüyen planlar.
          </h2>

          <div className="inline-flex items-center gap-2 mt-6 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            <button
              onClick={() => setYearly(false)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                !yearly ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Aylık
            </button>
            <button
              onClick={() => setYearly(true)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                yearly ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Yıllık
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[10px] font-bold">
                -%20
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              name: 'Başlangıç',
              desc: 'Küçük ofisler ve girişimler için eksiksiz demirbaş takibi.',
              price: '₺0',
              period: '/ sonsuza kadar ücretsiz',
              featured: false,
              features: [
                '50 adede kadar demirbaş kaydı',
                'QR etiket & PDF zimmet tutanağı',
                '1 şube / lokasyon',
                'CSV dışa aktarma'
              ],
              cta: 'Ücretsiz Başla',
              action: () => onGoAuth('register')
            },
            {
              name: 'Profesyonel',
              desc: 'Çok şubeli büyüyen şirketler ve IT ekipleri için en çok tercih edilen.',
              price: yearly ? '₺1.190' : '₺1.490',
              period: '/ ay + KDV',
              featured: true,
              features: [
                'Sınırsız demirbaş ve sarf stok kartı',
                'Çoklu şube & departman kırılımı',
                'Otomatik VUK amortisman & TCO',
                'Rol bazlı yetkilendirme (Admin/Personel)',
                'Garanti bitişi & kritik stok bildirimleri',
                'Fotoğraf yükleme & kamera QR sayım'
              ],
              cta: '14 Gün Ücretsiz Dene',
              action: () => onGoAuth('register')
            },
            {
              name: 'Kurumsal',
              desc: 'Holdings, üretim tesisleri ve özel entegrasyon gereksinimleri için.',
              price: 'Özel',
              period: 'yıllık sözleşme',
              featured: false,
              features: [
                'Profesyonel plandaki her şey',
                'Active Directory / SSO entegrasyonu',
                'Logo / SAP / Mikro ERP API bağlantısı',
                'Yerinde kurulum (On-Premise) seçeneği',
                'Özel müşteri başarı yöneticisi & SLA'
              ],
              cta: 'Teklif Al',
              action: () => {
                document.getElementById('iletisim')?.scrollIntoView({ behavior: 'smooth' });
              }
            }
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-7 flex flex-col justify-between border ${
                plan.featured
                  ? 'bg-gradient-to-b from-blue-950/40 to-[#0B0C10] border-blue-500/50 shadow-2xl shadow-blue-950/30 relative'
                  : 'bg-[#0B0C10] border-white/[0.08]'
              }`}
            >
              {plan.featured && (
                <span className="absolute -top-3 left-7 px-3 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> En Popüler
                </span>
              )}
              <div>
                <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{plan.desc}</p>
                <div className="mt-6 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                  <span className="text-xs text-zinc-500">{plan.period}</span>
                </div>
                <ul className="mt-6 space-y-3 text-xs text-zinc-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={plan.action}
                className={`mt-8 w-full py-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                  plan.featured
                    ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                    : 'bg-white/[0.06] text-white hover:bg-white/[0.12] border border-white/10'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ + ENTERPRISE CONTACT */}
      <section id="sss" className="py-20 px-5 sm:px-8 border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* FAQ */}
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-blue-400">SSS</div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              Sıkça Sorulan Sorular
            </h2>
            <div className="pt-2 space-y-2.5">
              {FAQS.map((item, i) => (
                <div
                  key={item.q}
                  className="rounded-xl border border-white/[0.08] bg-[#0B0C10] overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition ${
                        openFaq === i ? 'rotate-180 text-white' : ''
                      }`}
                    />
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-4 text-xs text-zinc-400 leading-relaxed border-t border-white/[0.05] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contact Form */}
          <div id="iletisim" className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#0B0C10] p-6 sm:p-7 space-y-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-blue-400">
                  Kurumsal Demo
                </div>
                <h3 className="text-xl font-bold text-white mt-1">
                  Ekibiniz için canlı sunum isteyin
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Özel şube yapısı, ERP entegrasyonu veya toplu veri aktarımı için bize ulaşın.
                </p>
              </div>
              <form onSubmit={handleContact} className="space-y-3.5">
                <input
                  required
                  value={contact.full_name}
                  onChange={(e) => setContact({ ...contact, full_name: e.target.value })}
                  placeholder="Ad Soyad *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
                <input
                  required
                  value={contact.company}
                  onChange={(e) => setContact({ ...contact, company: e.target.value })}
                  placeholder="Şirket Adı *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
                <input
                  required
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  placeholder="Kurumsal E-posta *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
                <textarea
                  rows={3}
                  value={contact.message}
                  onChange={(e) => setContact({ ...contact, message: e.target.value })}
                  placeholder="Kaç demirbaş ve şube yönetiyorsunuz?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  disabled={sending}
                  type="submit"
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sending ? 'Gönderiliyor...' : 'Demo Talebi Gönder'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* CORPORATE 4-COLUMN FOOTER */}
      <footer className="border-t border-white/[0.07] bg-[#040406] pt-16 pb-10 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8 pb-12 border-b border-white/[0.06]">
            <div className="col-span-2 md:col-span-4 space-y-3.5 pr-4">
              <div className="flex items-center gap-2.5">
                <img src="/favicon.svg?v=2" alt="VarlıkPro" className="w-7 h-7 rounded-lg shadow-sm" />
                <span className="font-display font-bold text-base text-white">VarlıkPro</span>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed max-w-xs">
                Çok şubeli şirketler için demirbaş, zimmet, fiziksel sayım, yazılım lisansı ve
                amortisman yönetimi platformu.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Tüm sistemler çevrimiçi (%99.98)
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Ürün
              </div>
              <ul className="space-y-2 text-xs text-zinc-500">
                <li><a href="#moduller" className="hover:text-white transition">Demirbaş Kataloğu</a></li>
                <li><a href="#nasil-calisir" className="hover:text-white transition">Zimmet & Tutanak</a></li>
                <li><a href="#moduller" className="hover:text-white transition">QR Fiziksel Sayım</a></li>
                <li><a href="#fiyatlandirma" className="hover:text-white transition">Fiyatlandırma</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Çözümler
              </div>
              <ul className="space-y-2 text-xs text-zinc-500">
                <li><a href="#nasil-calisir" className="hover:text-white transition">Bilgi Teknolojileri (IT)</a></li>
                <li><a href="#nasil-calisir" className="hover:text-white transition">Finans & VUK Amortisman</a></li>
                <li><a href="#moduller" className="hover:text-white transition">Sarf Malzeme & Depo</a></li>
                <li><a href="#iletisim" className="hover:text-white transition">Kurumsal Demo</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Güvenlik & Standartlar
              </div>
              <ul className="space-y-2 text-xs text-zinc-500">
                <li className="inline-flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-zinc-400" /> 2FA E-posta Doğrulama</li>
                <li className="flex items-center gap-1.5"><ClipboardCheck className="w-3.5 h-3.5 text-zinc-400" /> ISO 55001 Varlık Uyumlu</li>
                <li className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-zinc-400" /> KVKK & Rol Yetkilendirme</li>
                <li className="flex items-center gap-1.5"><Wrench className="w-3.5 h-3.5 text-zinc-400" /> 7/24 Kurumsal Destek</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
            <span>© {new Date().getFullYear()} VarlıkPro Teknoloji. Tüm hakları saklıdır.</span>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalDoc('kvkk')}
                className="hover:text-white transition cursor-pointer"
              >
                KVKK Aydınlatma Metni
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="hover:text-white transition cursor-pointer"
              >
                Gizlilik Politikası
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="hover:text-white transition cursor-pointer"
              >
                Kullanım Koşulları
              </button>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> İstanbul, Türkiye
              </span>
            </div>
          </div>
        </div>
      </footer>
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
