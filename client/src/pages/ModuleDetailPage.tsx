import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Calculator,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  QrCode,
  ShieldCheck,
  Truck
} from 'lucide-react';
import { Navbar } from '../components/Navbar';

export type ModuleInfo = {
  slug: string;
  category: string;
  title: string;
  summary: string;
  how: Array<{ num: string; title: string; desc: string }>;
  features: string[];
  previewRows: Array<[string, string, string]>;
};

export const MODULE_CATALOG: ModuleInfo[] = [
  {
    slug: 'envanter-yonetimi',
    category: 'OPERASYON',
    title: 'Envanter Yönetimi',
    summary:
      'Şirket içi tüm demirbaşları, sarf malzemeleri ve donanımları tek sicil kartında kaydedin; seri numarası, fatura ve garanti süreçlerini eksiksiz takip edin.',
    how: [
      {
        num: '1',
        title: 'Kaydedin ve etiketleyin',
        desc: 'Yeni alınan varlıkları fatura, tedarikçi ve seri no ile sisteme işleyin; tek tıkla 24’lü A4 QR etiket sayfası basın.'
      },
      {
        num: '2',
        title: 'Zimmetleyin ve onaylayın',
        desc: 'Depodaki müsait cihazı seçili personele atayın, kurum logolu PDF zimmet tutanağı üretin ve teslim onayı alın.'
      },
      {
        num: '3',
        title: 'Bakım, sayım ve takip',
        desc: 'Kamera ile QR fiziksel sayım yapın, arızaları yetkili servis kaydına dönüştürün ve amortismanı otomatik görün.'
      }
    ],
    features: [
      'Fotoğraflı & barkod/QR/RFID destekli demirbaş sicil kartı',
      '24’lü A4 toplu QR etiket baskısı',
      'Fatura ve garanti belgesi PDF arşivi',
      'Çok şubeli stok ve minimum eşik uyarıları',
      'Şubeler arası transfer ve kargo takip entegrasyonu',
      'UTF-8 Excel / CSV toplu içe ve dışa aktarım',
      'Garanti bitişi (30/90 gün) otomatik bildirimleri',
      'Tam zaman damgalı denetim günlüğü'
    ],
    previewRows: [
      ['DMB-2026-001', 'MacBook Pro 14" M3 Pro · Ahmet Yılmaz', 'Zimmetli'],
      ['DMB-2026-005', 'iPhone 16 Pro 256GB · Mehmet Demirtaş', 'Zimmetli'],
      ['DMB-2026-009', 'Dell Latitude 5550 U7 · IT Ana Depo', 'Depoda'],
      ['DMB-2026-008', 'Epson EB-FH52 Projeksiyon · Yetkili Servis', 'Serviste']
    ]
  },
  {
    slug: 'zimmet-tutanagi',
    category: 'İNSAN VE KÜLTÜR',
    title: 'Zimmet & Tutanak Yönetimi',
    summary:
      'Personel zimmet atamalarını, dijital teslim onaylarını, resmi PDF tutanaklarını ve işten çıkışlarda toplu iade süreçlerini tek ekrandan yönetin.',
    how: [
      {
        num: '1',
        title: 'Personele varlık atayın',
        desc: 'Müsait demirbaşı seçin, teslim koşulunu not edin ve aktif zimmet kaydını başlatın.'
      },
      {
        num: '2',
        title: 'PDF tutanak & dijital onay',
        desc: 'Şirket logosu, VKN ve imza alanlı resmi Zimmet Tutanağını PDF olarak alın; personel panelden teslimatı onaylasın.'
      },
      {
        num: '3',
        title: 'İade & işten çıkış kontrolü',
        desc: 'Personel ayrılışında üzerinde kalan tüm demirbaşları tek seferde topluca depoya iade alın.'
      }
    ],
    features: [
      'Şirket logolu ve VKN’li resmi PDF Zimmet Tutanağı',
      'Teslim Onaylı / Onay Bekliyor durum takibi',
      'İşten çıkışta tek tıkla toplu zimmet iadesi',
      'Personel bazlı geçmiş zimmet sicili',
      'İade sırasında cihaz durumu ve hasar kaydı',
      'Otomatik denetim izi loglaması'
    ],
    previewRows: [
      ['ZMT-0001', 'MacBook Pro 14" → Ahmet Yılmaz', 'Teslim Onaylı'],
      ['ZMT-0008', 'Renault Megane → Selin Arslan', 'Teslim Onaylı'],
      ['ZMT-0011', 'Zebra TC22 → Emre Çelik', 'Onay Bekliyor'],
      ['ZMT-0012', 'FortiGate 100F → Can Öztürk', 'Onay Bekliyor']
    ]
  },
  {
    slug: 'fiziksel-sayim',
    category: 'OPERASYON',
    title: 'QR Fiziksel Sayım & Kargo',
    summary:
      'Telefon veya bilgisayar kamerasıyla QR kodları okutarak şube bazlı fiziksel sayımları tamamlayın ve şubeler arası kargo sevkiyatlarını izleyin.',
    how: [
      {
        num: '1',
        title: 'Sayım oturumu başlatın',
        desc: 'İstanbul Merkez, Ankara Şube veya tüm şubeler için dönemsel sayım listesi oluşturun.'
      },
      {
        num: '2',
        title: 'Kamera ile QR tarayın',
        desc: 'Cihaz üzerindeki etiketi okutarak varlığı saniyeler içinde Doğrulandı olarak işaretleyin.'
      },
      {
        num: '3',
        title: 'Kargo ve eksik takibi',
        desc: 'Bulunamayan varlıkları raporlayın; şubeler arası gönderimleri kargo takip no ile izleyin.'
      }
    ],
    features: [
      'Tarayıcı tabanlı canlı kamera QR okuyucu',
      'Şube bazlı dönemsel sayım oturumları',
      'Doğrulandı / Kayıp / Bekliyor ilerleme yüzdesi',
      'Yurtiçi / MNG / Aras kargo takip kayıtları',
      'Teslim alınca otomatik şube ve konum güncelleme',
      'Yazdırılabilir sayım fark raporu'
    ],
    previewRows: [
      ['SAYIM-Q4', 'İstanbul Merkez Fiziksel Sayım (%92)', 'Aktif'],
      ['YK-8492014512', 'MacBook Pro → Ankara Şube (Yurtiçi Kargo)', 'Yolda'],
      ['MNG-550192837', 'Dell UltraSharp → İzmir Depo', 'Teslim Edildi']
    ]
  },
  {
    slug: 'vuk-amortisman',
    category: 'FİNANS VE MUHASEBE',
    title: 'VUK Amortisman & TCO',
    summary:
      'Demirbaşların faydalı ömrüne göre yıllık ve birikmiş amortisman tutarlarını, net defter değerini ve bakım dahil Toplam Sahip Olma Maliyetini hesaplayın.',
    how: [
      {
        num: '1',
        title: 'Alım & ömür tanımı',
        desc: 'Alım tarihi, bedeli ve faydalı ömür yılını girerek otomatik VUK doğrusal amortisman planı başlatın.'
      },
      {
        num: '2',
        title: 'Bakım giderlerini birleştirin',
        desc: 'Açılan servis kayıtlarındaki maliyetler otomatik olarak varlığın Toplam Sahip Olma Maliyetine (TCO) eklenir.'
      },
      {
        num: '3',
        title: 'Muhasebeye hazır dışa aktarım',
        desc: 'Tek tıkla UTF-8 CSV amortisman cetvelini veya tam sistem JSON yedeğini indirin.'
      }
    ],
    features: [
      'Otomatik yıllık & birikmiş amortisman hesabı',
      'Anlık Net Defter Değeri ve yıpranma yüzdesi',
      'Bakım gideri dahil TCO (Toplam Maliyet)',
      'Departman bazlı zimmet değeri dağılımı',
      'Yazılım lisans yıllık maliyet & yenileme takibi',
      'Excel uyumlu CSV amortisman cetveli'
    ],
    previewRows: [
      ['Net Defter Değeri', '18 Aktif Kurumsal Varlık', '₺1.266.365'],
      ['Brüt Alım Bedeli', 'Tüm Şubeler Konsolide', '₺2.480.400'],
      ['Yıllık Bakım & Servis', 'Tamamlanan & Açık Kayıtlar', '₺34.300']
    ]
  }
];

export function ModuleDetailPage({
  slug,
  demoEnabled = true,
  onSelectModule,
  onGoHome,
  onGoAuth,
  onEnterDemo
}: {
  slug: string;
  demoEnabled?: boolean;
  onSelectModule: (slug: string) => void;
  onGoHome: () => void;
  onGoAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
}) {
  const mod = MODULE_CATALOG.find((m) => m.slug === slug) || MODULE_CATALOG[0];
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const related = MODULE_CATALOG.filter((m) => m.slug !== mod.slug);

  const faqs = [
    {
      q: `${mod.title} modülünde mevcut Excel listemizi aktarabilir miyiz?`,
      a: 'Evet. Şablon CSV dosyasını indirip mevcut varlıklarınızı dakikalar içinde toplu olarak sisteme aktarabilirsiniz.'
    },
    {
      q: 'Kurumumuza özel şube ve kategorileri tanımlayabiliyor muyuz?',
      a: 'Evet. Yönetici ayarlarından tüm şube, departman, demirbaş ve sarf kategorilerini dilediğiniz gibi ekleyip düzenleyebilirsiniz.'
    },
    {
      q: 'Personel ve Yönetici yetkileri ayrı mı?',
      a: 'Evet. Yönetici hesapları tüm ekleme/silme/onay yetkilerine sahiptir; personel hesapları ise yalnızca görüntüleme, kendi zimmetini onaylama ve talep açma işlemlerini yapar.'
    }
  ];

  const getIcon = (s: string) => {
    if (s === 'zimmet-tutanagi') return FileCheck2;
    if (s === 'fiziksel-sayim') return QrCode;
    if (s === 'vuk-amortisman') return Calculator;
    return Boxes;
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0F1419] text-zinc-900 dark:text-zinc-100">
      <Navbar
        demoEnabled={demoEnabled}
        onGoAuth={onGoAuth}
        onEnterDemo={onEnterDemo}
        onGoHome={onGoHome}
      />

      {/* Kolekto Sticky Module Local Nav */}
      <div className="sticky top-16 z-40 bg-[#ECFDF5]/95 dark:bg-[#131B22]/95 backdrop-blur-md border-b border-emerald-200/70 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-200 hover:text-[#059669] dark:hover:text-[#34D399] whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Tüm Modüller</span>
            </button>
            <span className="text-zinc-300 dark:text-zinc-600">|</span>
            <div className="flex flex-wrap items-center gap-1">
              {MODULE_CATALOG.map((m) => (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => onSelectModule(m.slug)}
                  className={`px-2.5 py-1 rounded-full font-semibold whitespace-nowrap transition cursor-pointer ${
                    m.slug === mod.slug
                      ? 'bg-[#059669] text-white'
                      : 'text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-white/10'
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>
          </div>
          <div className="hidden md:flex items-center gap-5 font-medium text-zinc-600 dark:text-zinc-300 shrink-0">
            <a href="#how" className="hover:text-[#059669]">Nasıl Çalışır</a>
            <a href="#features" className="hover:text-[#059669]">Özellikler</a>
            <a href="#mod-faq" className="hover:text-[#059669]">Sık Sorulanlar</a>
          </div>
        </div>
      </div>

      {/* HERO */}
      <section className="relative overflow-hidden py-14 sm:py-20 px-5 sm:px-8 border-b border-zinc-200/80 dark:border-white/10 bg-gradient-to-br from-[#ECFDF5] via-white to-[#F0F9FF] dark:from-[#0F1419] dark:via-[#0F1419] dark:to-[#131C22]">
        <div className="pointer-events-none absolute inset-0 hero-grid-bg opacity-65 dark:opacity-30" />
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-400/20 dark:bg-[#059669]/20 blur-3xl animate-blob-drift" />
        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
              <button type="button" onClick={onGoHome} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">
                Ana Sayfa
              </button>
              <span>›</span>
              <span>Modüller</span>
              <span>›</span>
              <span className="font-semibold text-zinc-900 dark:text-white">{mod.title}</span>
            </div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#059669] dark:text-[#34D399]">
              {mod.category}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-zinc-950 dark:text-white tracking-tight">
              {mod.title}
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">{mod.summary}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={demoEnabled ? onEnterDemo : () => onGoAuth('register')}
                className="px-5 py-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
              >
                <span>{demoEnabled ? 'Canlı Panelde Dene' : 'Hemen Başla'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="px-5 py-3 rounded-lg bg-white dark:bg-white/[0.06] border border-zinc-300 dark:border-white/15 hover:bg-zinc-50 dark:hover:bg-white/[0.12] text-zinc-800 dark:text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
              >
                Tüm Modüller
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-[#0F1419] border border-white/10 p-5 shadow-2xl space-y-3 text-white">
              <div className="flex items-center justify-between text-xs border-b border-white/10 pb-3">
                <span className="font-mono text-[#34D399] font-semibold">varlikpro / {mod.slug}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                  Canlı Modül
                </span>
              </div>
              <div className="space-y-2">
                {mod.previewRows.map(([k, v, s]) => (
                  <div
                    key={k}
                    className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-[#34D399]">{k}</div>
                      <div className="font-medium text-zinc-100 truncate">{v}</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-200 text-[10px] font-semibold shrink-0">
                      {s}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NASIL ÇALIŞIR */}
      <section id="how" className="py-16 px-5 sm:px-8 bg-[#ECFDF5] dark:bg-[#131B22] border-b border-emerald-100 dark:border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#059669] dark:text-[#34D399] mb-2">
            {mod.title.toUpperCase()}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-white mb-8">
            Nasıl Çalışır
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {mod.how.map((step) => (
              <div key={step.num} className="p-6 rounded-2xl bg-white dark:bg-[#161C24] border border-emerald-200/70 dark:border-white/10 hover:border-[#059669]/60 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 space-y-3">
                <span className="w-8 h-8 rounded-lg bg-[#059669] text-white font-mono text-sm font-bold flex items-center justify-center">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">{step.title}</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NELER YAPABİLİRSİNİZ */}
      <section id="features" className="py-16 px-5 sm:px-8 bg-white dark:bg-[#0F1419]">
        <div className="max-w-7xl mx-auto">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#059669] dark:text-[#34D399] mb-2">
            ÖZELLİKLER
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-white mb-8">
            Neler Yapabilirsiniz
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {mod.features.map((f) => (
              <div
                key={f}
                className="p-4 rounded-xl bg-zinc-50 dark:bg-[#161C24] border border-zinc-200 dark:border-white/10 flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* İLGİLİ MODÜLLER */}
      <section className="py-14 px-5 sm:px-8 bg-[#ECFDF5] dark:bg-[#131B22] border-y border-emerald-100 dark:border-white/10">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-white mb-6">
            İlgili Modüller
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {related.map((r) => {
              const Icon = getIcon(r.slug);
              return (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => onSelectModule(r.slug)}
                  className="group text-left p-5 rounded-2xl bg-white dark:bg-[#161C24] border border-emerald-200/70 dark:border-white/10 hover:border-[#059669] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 cursor-pointer space-y-2"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#059669] dark:text-[#34D399] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-zinc-950 dark:text-white">{r.title}</div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2">{r.summary}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="mod-faq" className="py-14 px-5 sm:px-8 bg-white dark:bg-[#0F1419]">
        <div className="max-w-4xl mx-auto space-y-4">
          <h2 className="font-display text-2xl font-extrabold text-zinc-950 dark:text-white">Sık Sorulanlar</h2>
          {faqs.map((item, i) => (
            <div key={item.q} className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#161C24] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="text-sm font-semibold text-zinc-900 dark:text-white">{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-zinc-500 dark:text-zinc-400 transition ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && (
                <div className="px-5 pb-4 text-xs text-zinc-600 dark:text-zinc-300 bg-white dark:bg-[#0F1419] pt-3 border-t border-zinc-200 dark:border-white/10">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CLOSING CTA + FOOTER */}
      <section className="py-14 px-5 sm:px-8 bg-[#0F1419] text-white text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Şirketinizi tek yerden yönetmeye başlayın.
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300">
            Tüm envanter, zimmet, sayım ve amortisman süreçlerinizi dakikalar içinde kurun.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={demoEnabled ? onEnterDemo : () => onGoAuth('register')}
              className="px-5 py-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer"
            >
              {demoEnabled ? 'Canlı Demoyu Aç' : 'Hesap Oluştur'}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              Ana Sayfaya Dön
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
