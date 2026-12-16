import type { Lang } from './i18n';

export type HeroTabKey = 'overview' | 'assets' | 'assignments' | 'inventory' | 'audits' | 'reports';

export interface LandingCopy {
  heroTabs: Record<HeroTabKey, string>;
  heroMore: string;
  heroLive: string;
  heroOpenPanel: string;
  heroLogin: string;
  chart1Title: string;
  chart2Title: string;
  kpiSets: Record<
    HeroTabKey,
    {
      subTabs: string[];
      kpiLabels: [string, string, string, string, string, string];
      leftTableTitle: string;
      rightTableTitle: string;
    }
  >;
  valueCards: Array<{ from: string; to: string; title: string; desc: string }>;
  moduleGroups: Array<{
    id: string;
    label: string;
    heading: string;
    items: Array<{ slug: string; title: string; desc: string }>;
  }>;
  faqEyebrow: string;
  faqTitle: string;
  faqGroups: Array<{
    id: string;
    label: string;
    items: Array<{ q: string; a: string }>;
  }>;
  contactEyebrow: string;
  contactTitle: string;
  contactSubtitle: string;
  contactFullName: string;
  contactCompany: string;
  contactEmail: string;
  contactMessage: string;
  contactKvkkLink: string;
  contactKvkkText: string;
  contactSending: string;
  contactSubmit: string;
  footerDesc: string;
  footerRights: string;
  footerPages: string;
  footerAccount: string;
  footerStandards: string;
  footerAssetMgmt: string;
  footerPrivacy: string;
  footerTerms: string;
  footerCreateAccount: string;
  footerLocation: string;
}

const TR_COPY: LandingCopy = {
  heroTabs: {
    overview: 'Genel Bakış',
    assets: 'Demirbaşlar',
    assignments: 'Zimmetler',
    inventory: 'Sarf & Stok',
    audits: 'Fiziksel Sayım',
    reports: 'Amortisman',
  },
  heroMore: 'çok daha fazlası…',
  heroLive: 'Canlı',
  heroOpenPanel: 'Paneli Aç →',
  heroLogin: 'Giriş →',
  chart1Title: 'Aylık Varlık Yatırımı',
  chart2Title: 'Zimmet & Bakım Trendi',
  kpiSets: {
    overview: {
      subTabs: ['Pano', 'Demirbaşlar', 'Zimmetler', 'Sarf & Stok', 'Sayım', 'Amortisman'],
      kpiLabels: ['Net Defter Değeri', 'Brüt Alım', 'Zimmetli Varlık', 'Depoda Hazır', 'Serviste', 'Kritik Stok'],
      leftTableTitle: 'Yüksek Değerli Varlıklar',
      rightTableTitle: 'Son Zimmet & Hareketler',
    },
    assets: {
      subTabs: ['Tüm Kayıtlar', 'Bilgisayar & IT', 'Mobil Cihaz', 'Araç & Filo', 'QR Baskı'],
      kpiLabels: ['Toplam Demirbaş', 'Bilgisayar & IT', 'Mobil & Terminal', 'Araç & Mobilya', 'Fatura Arşivi', 'QR Etiketli'],
      leftTableTitle: 'Demirbaş Sicil Listesi',
      rightTableTitle: 'Garanti & Tedarikçi',
    },
    assignments: {
      subTabs: ['Aktif Zimmetler', 'Onay Bekleyenler', 'PDF Tutanaklar', 'İade Geçmişi'],
      kpiLabels: ['Aktif Zimmet', 'Teslim Onaylı', 'Onay Bekleyen', 'İade Edilen', 'PDF Tutanak', 'Kullanım Oranı'],
      leftTableTitle: 'Aktif Zimmet Kayıtları',
      rightTableTitle: 'Departman Dağılımı',
    },
    inventory: {
      subTabs: ['Stok Kartları', 'Kritik Seviye', 'Giriş / Çıkış', 'Tedarikçiler'],
      kpiLabels: ['Sarf Kalem', 'Kritik Eşik Altı', 'Toplam Stok Değeri', 'Son 30 Gün Çıkış', 'Aktif Tedarikçi', 'Depo Lokasyonu'],
      leftTableTitle: 'Kritik Stok Uyarıları',
      rightTableTitle: 'Son Stok Hareketleri',
    },
    audits: {
      subTabs: ['Sayım Oturumları', 'Kamera QR Tara', 'Kargo Sevkiyatları'],
      kpiLabels: ['Aktif Sayım', 'Doğrulanan', 'Eksik / İnceleme', 'Tamamlanma', 'Yoldaki Kargo', 'Teslim Edilen'],
      leftTableTitle: 'İstanbul Merkez Q4 Sayım',
      rightTableTitle: 'Şube Kargo Takibi',
    },
    reports: {
      subTabs: ['Amortisman Cetveli', 'TCO Analizi', 'Yazılım Lisansları', 'CSV / JSON'],
      kpiLabels: ['Brüt Portföy', 'Net Defter Değeri', 'Birikmiş Yıpranma', 'Bakım Gideri', 'Lisans Yıllık', 'CSV Rapor'],
      leftTableTitle: 'VUK Amortisman Özeti',
      rightTableTitle: 'Yaklaşan Lisanslar',
    },
  },
  valueCards: [
    { from: 'E-posta', to: 'Akış', title: 'Talepler beklemez, ilerler.', desc: 'Personelin açtığı donanım, sarf ve arıza talepleri tek onay ile zimmet veya bakım kaydına dönüşür.' },
    { from: 'Excel', to: 'Tek Merkez', title: 'Her bilgi tek yerde, bir kez.', desc: 'Seri no, fatura PDF’i, garanti bitişi ve zimmet geçmişi aynı varlık kartında tutulur.' },
    { from: 'Kâğıt', to: 'Dijital Tutanak', title: 'Bilgi şirkette kalır.', desc: 'Personel işten ayrıldığında üzerindeki tüm demirbaşlar görülür ve tek tıkla topluca iade alınır.' },
    { from: 'Sormak', to: 'Görmek', title: 'Durumu sormayın, görün.', desc: 'Hangi cihaz kimde, hangisi serviste veya şube yolunda anlık olarak canlı panelden izleyin.' },
    { from: 'Sürpriz', to: 'Erken Uyarı', title: 'Sorunu büyümeden yakalayın.', desc: 'Garanti süresi dolan cihazlar ve kritik eşiğin altına düşen sarf stoklar otomatik uyarı üretir.' },
    { from: 'Manuel', to: 'Otomatik VUK', title: 'Sahadan muhasebeye tek akış.', desc: 'QR sayım sonuçları, bakım giderleri ve VUK amortisman cetveli Excel/CSV olarak anında indirilir.' },
  ],
  moduleGroups: [
    {
      id: 'operasyon',
      label: 'Operasyon',
      heading: 'Tüm envanterinizi uçtan uca yönetin.',
      items: [
        { slug: 'envanter-yonetimi', title: 'Envanter Yönetimi', desc: 'Demirbaş sicil kartları, 24’lü A4 QR baskı, fatura PDF arşivi ve sarf stok takibi.' },
        { slug: 'fiziksel-sayim', title: 'QR Fiziksel Sayım & Kargo', desc: 'Kamera ile QR sayım oturumları, şubeler arası transfer ve kargo takip kayıtları.' },
      ],
    },
    {
      id: 'ik',
      label: 'İnsan ve Kültür',
      heading: 'Zimmet ve personel sorumluluğunu netleştirin.',
      items: [
        { slug: 'zimmet-tutanagi', title: 'Zimmet & Tutanak Yönetimi', desc: 'Kurum logolu PDF zimmet tutanağı, dijital personel onayı ve işten çıkışta toplu iade.' },
      ],
    },
    {
      id: 'finans',
      label: 'Finans ve Muhasebe',
      heading: 'Maliyet ve amortismanı otomatik hesaplayın.',
      items: [
        { slug: 'vuk-amortisman', title: 'VUK Amortisman & TCO', desc: 'Net defter değeri, bakım giderleri dahil TCO analizi ve Excel/CSV cetvel çıktısı.' },
      ],
    },
    {
      id: 'guvenlik',
      label: 'Hukuk ve Güvenlik',
      heading: 'Kurumsal verilerinizi koruma altına alın.',
      items: [
        { slug: 'envanter-yonetimi', title: '2FA E-Posta Doğrulama & Rol', desc: '6 haneli tek kullanımlık e-posta doğrulama kodu, Yönetici/Personel rolleri ve denetim izi.' },
        { slug: 'vuk-amortisman', title: 'Bulut Yedek & Şube Yetkisi', desc: 'Kalıcı Turso Cloud veritabanı, tek tıkla JSON yedekleme ve şube bazlı filtreleme.' },
      ],
    },
  ],
  faqEyebrow: 'SIKÇA SORULAN SORULAR',
  faqTitle: 'Karar vermeden önce bilmek istedikleriniz.',
  faqGroups: [
    {
      id: 'genel',
      label: 'Genel',
      items: [
        { q: 'VarlıkPro hangi şirketler için uygundur?', a: 'Çok şubeli KOBİ’lerden büyük ölçekli kurumlara kadar bilgisayar, araç, mobilya, el terminali ve ofis sarf malzemesi yöneten tüm ekipler için uygundur.' },
        { q: 'Demirbaş ile Sarf Malzeme arasındaki fark nedir?', a: 'Demirbaşlar seri numaralı, zimmetlenen ve amortismana tabi sabit varlıklardır. Sarf malzemeler ise adet/kutu bazında kritik stok eşiği takip edilen tüketim kalemleridir.' },
        { q: 'Verilerimiz bulutta kalıcı olarak saklanıyor mu?', a: 'Evet. Tüm kullanıcı hesapları, demirbaşlar, zimmetler ve sistem ayarları bulut veritabanında kalıcı olarak saklanır; ayrıca dilediğiniz an JSON tam yedeği indirebilirsiniz.' },
      ],
    },
    {
      id: 'surecler',
      label: 'Süreçler',
      items: [
        { q: 'QR kodları telefon veya laptop kamerasıyla okutabilir miyiz?', a: 'Evet. Sistem her demirbaş için QR etiketi üretir ve 24’lü A4 baskı sayfası hazırlar. Sayım ekranındaki QR Tarayıcı ile doğrudan kameradan okutabilirsiniz.' },
        { q: 'İşten ayrılan personelin zimmetleri nasıl iade alınıyor?', a: 'Personel sayfasındaki İşten Çıkış işlemiyle personelin üzerindeki tüm aktif demirbaşlar tek tıkla depoya iade alınır.' },
      ],
    },
    {
      id: 'guvenlik',
      label: 'Güvenlik & Veri',
      items: [
        { q: 'Giriş ve kayıt işlemleri nasıl korunuyor?', a: 'Tüm giriş, yeni hesap kaydı ve şifre sıfırlama işlemleri kayıtlı e-posta adresine gönderilen 6 haneli tek kullanımlık doğrulama kodu (OTP) ile korunur.' },
        { q: 'Aynı e-posta ile ikinci hesap açılabilir mi?', a: 'Hayır. Her e-posta adresi sistemde benzersizdir ve aynı e-posta ile mükerrer kayıt engellenir.' },
      ],
    },
  ],
  contactEyebrow: 'BİZE ULAŞIN',
  contactTitle: 'Şirketinizin dijital dönüşüm yolculuğuna birlikte başlayalım.',
  contactSubtitle: 'Çok şubeli yapı, mevcut envanter listesinin aktarımı veya kurumsal sunum için formu doldurun.',
  contactFullName: 'Adınız Soyadınız *',
  contactCompany: 'Şirket Adı *',
  contactEmail: 'Kurumsal E-Posta *',
  contactMessage: 'Kaç demirbaş ve şube yönetiyorsunuz?',
  contactKvkkLink: 'KVKK Aydınlatma Metni',
  contactKvkkText: 'kapsamında iletişime geçilmesini onaylıyorum.',
  contactSending: 'Gönderiliyor...',
  contactSubmit: 'Görüşme Talebi Gönder',
  footerDesc: 'Kurumsal demirbaş, zimmet, fiziksel sayım, sarf stok ve amortisman yönetimi platformu.',
  footerRights: 'VarlıkPro. Tüm hakları saklıdır.',
  footerPages: 'SAYFALAR',
  footerAccount: 'HESAP',
  footerStandards: 'STANDARTLAR',
  footerAssetMgmt: 'Envanter Yönetimi',
  footerPrivacy: 'Gizlilik & KVKK',
  footerTerms: 'Kullanım Koşulları',
  footerCreateAccount: 'Hesap Oluştur',
  footerLocation: 'İstanbul, Türkiye',
};

const EN_COPY: LandingCopy = {
  heroTabs: {
    overview: 'Overview',
    assets: 'Fixed Assets',
    assignments: 'Custody',
    inventory: 'Stock & Supplies',
    audits: 'Physical Audit',
    reports: 'Depreciation',
  },
  heroMore: 'and much more…',
  heroLive: 'Live',
  heroOpenPanel: 'Open Panel →',
  heroLogin: 'Sign In →',
  chart1Title: 'Monthly Asset Investment',
  chart2Title: 'Custody & Maintenance Trend',
  kpiSets: {
    overview: {
      subTabs: ['Dashboard', 'Assets', 'Custody', 'Stock', 'Audit', 'Depreciation'],
      kpiLabels: ['Net Book Value', 'Gross Purchase', 'Assigned Assets', 'In Warehouse', 'In Service', 'Critical Stock'],
      leftTableTitle: 'High-Value Assets',
      rightTableTitle: 'Recent Custody & Activity',
    },
    assets: {
      subTabs: ['All Records', 'Computers & IT', 'Mobile Devices', 'Fleet & Vehicles', 'QR Print'],
      kpiLabels: ['Total Assets', 'Computers & IT', 'Mobile & Terminals', 'Fleet & Furniture', 'Invoice Archive', 'QR Labeled'],
      leftTableTitle: 'Asset Registry List',
      rightTableTitle: 'Warranty & Suppliers',
    },
    assignments: {
      subTabs: ['Active Custody', 'Pending Approval', 'PDF Receipts', 'Return History'],
      kpiLabels: ['Active Custody', 'Confirmed', 'Pending', 'Returned', 'PDF Receipts', 'Utilization'],
      leftTableTitle: 'Active Custody Records',
      rightTableTitle: 'Department Breakdown',
    },
    inventory: {
      subTabs: ['Stock Cards', 'Critical Level', 'In / Out', 'Suppliers'],
      kpiLabels: ['Stock Items', 'Below Threshold', 'Total Stock Value', '30-Day Outbound', 'Active Suppliers', 'Locations'],
      leftTableTitle: 'Critical Stock Alerts',
      rightTableTitle: 'Recent Stock Movements',
    },
    audits: {
      subTabs: ['Audit Sessions', 'Camera QR Scan', 'Shipments'],
      kpiLabels: ['Active Audit', 'Verified', 'Missing / Review', 'Completion', 'In Transit', 'Delivered'],
      leftTableTitle: 'HQ Q4 Physical Audit',
      rightTableTitle: 'Branch Shipment Tracking',
    },
    reports: {
      subTabs: ['Depreciation Table', 'TCO Analysis', 'Software Licenses', 'CSV / JSON'],
      kpiLabels: ['Gross Portfolio', 'Net Book Value', 'Accumulated Depr.', 'Maintenance Cost', 'Annual Licenses', 'CSV Report'],
      leftTableTitle: 'Depreciation Summary',
      rightTableTitle: 'Upcoming Renewals',
    },
  },
  valueCards: [
    { from: 'Email', to: 'Workflow', title: 'Requests move forward, never stall.', desc: 'Hardware, supply, and repair requests turn into custody or maintenance records with one approval.' },
    { from: 'Excel', to: 'Single Hub', title: 'Every detail in one place, once.', desc: 'Serial numbers, invoice PDFs, warranty dates, and custody history live on a single asset card.' },
    { from: 'Paper', to: 'Digital Receipt', title: 'Institutional memory stays intact.', desc: 'When an employee leaves, all assigned assets are listed and returned in bulk with one click.' },
    { from: 'Asking', to: 'Seeing', title: 'Don’t ask for status—see it.', desc: 'Track who holds which device, what is in repair, or in transit between branches in real time.' },
    { from: 'Surprises', to: 'Early Alerts', title: 'Catch issues before they grow.', desc: 'Expiring warranties and low consumables automatically trigger actionable notifications.' },
    { from: 'Manual', to: 'Automated', title: 'One flow from field to finance.', desc: 'QR audit results, service costs, and depreciation schedules export to CSV/Excel instantly.' },
  ],
  moduleGroups: [
    {
      id: 'operasyon',
      label: 'Operations',
      heading: 'Manage your entire inventory end-to-end.',
      items: [
        { slug: 'envanter-yonetimi', title: 'Asset & Inventory Management', desc: 'Asset registry cards, 24-up A4 QR printing, invoice PDF archive, and consumables tracking.' },
        { slug: 'fiziksel-sayim', title: 'QR Physical Audit & Logistics', desc: 'Camera-based QR audit sessions, inter-branch transfers, and shipment tracking.' },
      ],
    },
    {
      id: 'ik',
      label: 'People & Culture',
      heading: 'Clarify custody and employee accountability.',
      items: [
        { slug: 'zimmet-tutanagi', title: 'Custody & Receipt Management', desc: 'Branded PDF custody forms, digital signature confirmation, and offboarding bulk returns.' },
      ],
    },
    {
      id: 'finans',
      label: 'Finance & Accounting',
      heading: 'Automate cost and depreciation calculations.',
      items: [
        { slug: 'vuk-amortisman', title: 'Depreciation & TCO Analytics', desc: 'Net book value, total cost of ownership including maintenance, and CSV/Excel exports.' },
      ],
    },
    {
      id: 'guvenlik',
      label: 'Legal & Security',
      heading: 'Keep your corporate data protected.',
      items: [
        { slug: 'envanter-yonetimi', title: '2FA Email OTP & Role Control', desc: '6-digit one-time email codes, Admin/Staff permissions, and full audit trails.' },
        { slug: 'vuk-amortisman', title: 'Cloud Backup & Branch Access', desc: 'Persistent cloud database, one-click JSON backup, and branch-level filtering.' },
      ],
    },
  ],
  faqEyebrow: 'FREQUENTLY ASKED QUESTIONS',
  faqTitle: 'Everything you need to know before deciding.',
  faqGroups: [
    {
      id: 'genel',
      label: 'General',
      items: [
        { q: 'Which companies is VarlıkPro built for?', a: 'From multi-branch SMEs to large enterprises managing computers, vehicles, furniture, handheld terminals, and office supplies.' },
        { q: 'What is the difference between Fixed Assets and Consumables?', a: 'Fixed assets have serial numbers, custody records, and depreciation. Consumables are tracked by unit/box count with critical stock thresholds.' },
        { q: 'Is our data stored permanently in the cloud?', a: 'Yes. All accounts, assets, custody records, and settings are stored persistently in the cloud database, with full JSON backup anytime.' },
      ],
    },
    {
      id: 'surecler',
      label: 'Workflows',
      items: [
        { q: 'Can we scan QR codes with a phone or laptop camera?', a: 'Yes. The system generates QR labels for every asset and prepares 24-up A4 print sheets ready for instant camera scanning.' },
        { q: 'How are assets returned when an employee leaves?', a: 'Use the Offboarding action on the Staff page to return all active assets assigned to that employee in one click.' },
      ],
    },
    {
      id: 'guvenlik',
      label: 'Security & Data',
      items: [
        { q: 'How are sign-in and registration protected?', a: 'All logins, sign-ups, and password resets are protected with a 6-digit one-time verification code (OTP) sent to your email.' },
        { q: 'Can two accounts be created with the same email?', a: 'No. Every email address is unique in the system and duplicate registrations are blocked.' },
      ],
    },
  ],
  contactEyebrow: 'CONTACT US',
  contactTitle: 'Let’s start your company’s digital transformation together.',
  contactSubtitle: 'Fill out the form for multi-branch setups, inventory imports, or an enterprise walkthrough.',
  contactFullName: 'Full Name *',
  contactCompany: 'Company Name *',
  contactEmail: 'Work Email *',
  contactMessage: 'How many assets and branches do you manage?',
  contactKvkkLink: 'Privacy & Data Policy',
  contactKvkkText: 'I consent to being contacted under this policy.',
  contactSending: 'Sending...',
  contactSubmit: 'Send Inquiry',
  footerDesc: 'Enterprise fixed asset, custody, physical audit, consumables, and depreciation management platform.',
  footerRights: 'VarlıkPro. All rights reserved.',
  footerPages: 'PAGES',
  footerAccount: 'ACCOUNT',
  footerStandards: 'STANDARDS',
  footerAssetMgmt: 'Asset Management',
  footerPrivacy: 'Privacy & GDPR',
  footerTerms: 'Terms of Use',
  footerCreateAccount: 'Create Account',
  footerLocation: 'Istanbul, Turkey',
};

const AR_COPY: LandingCopy = {
  heroTabs: { overview: 'نظرة عامة', assets: 'الأصول الثابتة', assignments: 'العُهد', inventory: 'المخزون', audits: 'الجرد الفعلي', reports: 'الإهلاك' },
  heroMore: 'والمزيد…',
  heroLive: 'مباشر',
  heroOpenPanel: 'فتح اللوحة →',
  heroLogin: 'تسجيل الدخول →',
  chart1Title: 'الاستثمار الشهري في الأصول',
  chart2Title: 'اتجاه العُهد والصيانة',
  kpiSets: {
    overview: { subTabs: ['اللوحة', 'الأصول', 'العُهد', 'المخزون', 'الجرد', 'الإهلاك'], kpiLabels: ['صافي القيمة الدفترية', 'إجمالي الشراء', 'الأصول المعهودة', 'جاهز بالمستودع', 'قيد الصيانة', 'مخزون حرج'], leftTableTitle: 'الأصول عالية القيمة', rightTableTitle: 'أحدث العُهد والحركات' },
    assets: { subTabs: ['كل السجلات', 'الحاسوب وتقنية المعلومات', 'الأجهزة المحمولة', 'الأسطول والمركبات', 'طباعة QR'], kpiLabels: ['إجمالي الأصول', 'تقنية المعلومات', 'الهواتف والأجهزة', 'المركبات والأثاث', 'أرشيف الفواتير', 'ملصقات QR'], leftTableTitle: 'سجل الأصول الثابتة', rightTableTitle: 'الضمان والموردون' },
    assignments: { subTabs: ['العُهد النشطة', 'بانتظار الموافقة', 'نماذج PDF', 'سجل الإرجاع'], kpiLabels: ['العُهد النشطة', 'تم التسليم', 'بانتظار التأكيد', 'المرتجعة', 'نماذج PDF', 'نسبة الاستخدام'], leftTableTitle: 'سجلات العُهد النشطة', rightTableTitle: 'توزيع الأقسام' },
    inventory: { subTabs: ['بطاقات المخزون', 'المستوى الحرج', 'دخول / خروج', 'الموردون'], kpiLabels: ['أصناف المستهلكات', 'دون الحد الحرج', 'قيمة المخزون', 'صرف 30 يوماً', 'الموردون', 'المستودعات'], leftTableTitle: 'تنبيهات المخزون الحرج', rightTableTitle: 'أحدث حركات المخزون' },
    audits: { subTabs: ['جلسات الجرد', 'مسح QR بالكاميرا', 'الشحنات'], kpiLabels: ['الجرد النشط', 'تم التحقق', 'مفقود / مراجعة', 'نسبة الإنجاز', 'شحنات بالطريق', 'تم التسليم'], leftTableTitle: 'جرد المقر الرئيسي Q4', rightTableTitle: 'تتبع شحنات الفروع' },
    reports: { subTabs: ['جدول الإهلاك', 'تحليل TCO', 'تراخيص البرامج', 'CSV / JSON'], kpiLabels: ['إجمالي المحفظة', 'صافي القيمة', 'الإهلاك المتراكم', 'تكلفة الصيانة', 'التراخيص السنوية', 'تقرير CSV'], leftTableTitle: 'ملخص الإهلاك الضريبي', rightTableTitle: 'التراخيص القادمة' },
  },
  valueCards: [
    { from: 'البريد', to: 'سير العمل', title: 'الطلبات تتحرك فوراً ولا تتوقف.', desc: 'طلبات الأجهزة والمستلزمات والأعطال تتحول بموافقة واحدة إلى سجل عهدة أو صيانة.' },
    { from: 'إكسل', to: 'مركز موحد', title: 'كل معلومة في مكان واحد.', desc: 'الرقم التسلسلي والفاتورة وتاريخ انتهاء الضمان وسجل العهدة في بطاقة أصل واحدة.' },
    { from: 'الورق', to: 'محضر رقمي', title: 'تبقى البيانات داخل الشركة.', desc: 'عند مغادرة الموظف تظهر جميع عُهده ويتم استردادها بنقرة واحدة.' },
    { from: 'السؤال', to: 'الرؤية', title: 'لا تسأل عن الحالة، شاهدها.', desc: 'تابع أي جهاز مع من، وما هو قيد الصيانة أو في الطريق بين الفروع لحظياً.' },
    { from: 'المفاجآت', to: 'إنذار مبكر', title: 'اكتشف المشاكل قبل تفاقمها.', desc: 'انتهاء الضمان ونقص المخزون يولدان تنبيهات تلقائية قبل حدوث الأعطال.' },
    { from: 'يدوي', to: 'تلقائي', title: 'تدفق واحد من الميدان للمحاسبة.', desc: 'نتائج جرد QR وتكاليف الصيانة وجداول الإهلاك تُصدّر فوراً بصيغة CSV/Excel.' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: 'العمليات', heading: 'أدر مخزونك بالكامل من البداية للنهاية.', items: [{ slug: 'envanter-yonetimi', title: 'إدارة الأصول والمخزون', desc: 'بطاقات الأصول، طباعة 24 ملصق QR، أرشيف الفواتير وتتبع المستهلكات.' }, { slug: 'fiziksel-sayim', title: 'الجرد الفعلي بـ QR والشحن', desc: 'جلسات جرد بالكاميرا، النقل بين الفروع وتتبع الشحنات.' }] },
    { id: 'ik', label: 'الموارد البشرية', heading: 'وضّح مسؤولية العُهد والموظفين.', items: [{ slug: 'zimmet-tutanagi', title: 'إدارة العُهد والمحاضر', desc: 'محاضر PDF بشعار الشركة، توقيع رقمي واسترداد جماعي عند إنهاء الخدمة.' }] },
    { id: 'finans', label: 'المالية والمحاسبة', heading: 'احسب التكاليف والإهلاك تلقائياً.', items: [{ slug: 'vuk-amortisman', title: 'الإهلاك وتحليل التكلفة TCO', desc: 'صافي القيمة الدفترية، تكاليف الصيانة وتصدير جداول CSV/Excel.' }] },
    { id: 'guvenlik', label: 'القانون والأمان', heading: 'حافظ على أمان بيانات شركتك.', items: [{ slug: 'envanter-yonetimi', title: 'التحقق الثنائي OTP والصلاحيات', desc: 'رمز تحقق من 6 أرقام عبر البريد، أدوار المدير/الموظف وسجل التدقيق.' }, { slug: 'vuk-amortisman', title: 'النسخ السحابي وصلاحيات الفروع', desc: 'قاعدة بيانات سحابية دائمة، نسخ احتياطي JSON بنقرة وتصفية حسب الفرع.' }] },
  ],
  faqEyebrow: 'الأسئلة الشائعة',
  faqTitle: 'كل ما تحتاج معرفته قبل اتخاذ القرار.',
  faqGroups: [
    { id: 'genel', label: 'عام', items: [{ q: 'لأي شركات يناسب VarlıkPro؟', a: 'يناسب الشركات الصغيرة متعددة الفروع والمؤسسات الكبرى التي تدير الحواسيب والمركبات والأثاث والمستلزمات.' }, { q: 'ما الفرق بين الأصول الثابتة والمواد الاستهلاكية؟', a: 'الأصول الثابتة لها أرقام تسلسلية وعُهد وإهلاك، بينما تُتبع المستهلكات بالعدد مع حد تنبيه للمخزون.' }, { q: 'هل تُحفظ بياناتنا بشكل دائم في السحابة؟', a: 'نعم، تُحفظ جميع الحسابات والأصول والعُهد والإعدادات في قاعدة بيانات سحابية دائمة مع إمكانية تنزيل نسخة JSON.' }] },
    { id: 'surecler', label: 'العمليات', items: [{ q: 'هل يمكن مسح رموز QR بكاميرا الهاتف أو اللابتوب؟', a: 'نعم، ينشئ النظام ملصقات QR لكل أصل ويجهز صفحات طباعة A4 من 24 ملصقاً جاهزة للمسح بالكاميرا.' }, { q: 'كيف تُسترد العُهد عند مغادرة الموظف؟', a: 'من صفحة الموظفين عبر إجراء إنهاء الخدمة يتم إرجاع جميع الأصول النشطة للمستودع بنقرة واحدة.' }] },
    { id: 'guvenlik', label: 'الأمان والبيانات', items: [{ q: 'كيف تتم حماية تسجيل الدخول وإنشاء الحساب؟', a: 'جميع عمليات الدخول والتسجيل وإعادة تعيين كلمة المرور محمية برمز تحقق مؤقت (OTP) من 6 أرقام عبر البريد.' }, { q: 'هل يمكن فتح حسابين بنفس البريد الإلكتروني؟', a: 'لا، كل بريد إلكتروني فريد في النظام ويتم منع التسجيل المكرر.' }] },
  ],
  contactEyebrow: 'تواصل معنا',
  contactTitle: 'لنبدأ رحلة التحول الرقمي لشركتك معاً.',
  contactSubtitle: 'املأ النموذج لإعداد الفروع المتعددة أو استيراد قوائم المخزون أو طلب عرض مؤسسي.',
  contactFullName: 'الاسم الكامل *',
  contactCompany: 'اسم الشركة *',
  contactEmail: 'البريد الإلكتروني للعمل *',
  contactMessage: 'كم عدد الأصول والفروع التي تديرها؟',
  contactKvkkLink: 'سياسة الخصوصية وحماية البيانات',
  contactKvkkText: 'أوافق على التواصل معي وفق هذه السياسة.',
  contactSending: 'جاري الإرسال...',
  contactSubmit: 'إرسال طلب العرض',
  footerDesc: 'منصة مؤسسية لإدارة الأصول الثابتة والعُهد والجرد الفعلي والمخزون والإهلاك.',
  footerRights: 'VarlıkPro. جميع الحقوق محفوظة.',
  footerPages: 'الصفحات',
  footerAccount: 'الحساب',
  footerStandards: 'المعايير',
  footerAssetMgmt: 'إدارة الأصول',
  footerPrivacy: 'الخصوصية والبيانات',
  footerTerms: 'شروط الاستخدام',
  footerCreateAccount: 'إنشاء حساب',
  footerLocation: 'إسطنبول، تركيا',
};

const ZH_COPY: LandingCopy = {
  heroTabs: { overview: '总览', assets: '固定资产', assignments: '领用管理', inventory: '耗材库存', audits: 'QR盘点', reports: '折旧核算' },
  heroMore: '更多功能…',
  heroLive: '实时',
  heroOpenPanel: '进入面板 →',
  heroLogin: '登录 →',
  chart1Title: '月度资产投入',
  chart2Title: '领用与维保趋势',
  kpiSets: {
    overview: { subTabs: ['仪表盘', '资产', '领用', '库存', '盘点', '折旧'], kpiLabels: ['资产净值', '采购总额', '已领用资产', '仓库待用', '维修中', '紧缺库存'], leftTableTitle: '高价值资产', rightTableTitle: '近期领用动态' },
    assets: { subTabs: ['全部记录', '电脑与IT', '移动设备', '车辆设备', 'QR打印'], kpiLabels: ['资产总数', '电脑与IT', '移动终端', '车辆办公', '发票归档', 'QR贴标'], leftTableTitle: '固定资产台账', rightTableTitle: '保修与供应商' },
    assignments: { subTabs: ['当前领用', '待确认', 'PDF单据', '归还记录'], kpiLabels: ['有效领用', '已签收', '待确认', '已归还', 'PDF领用单', '使用率'], leftTableTitle: '当前领用明细', rightTableTitle: '部门分布' },
    inventory: { subTabs: ['库存卡片', '预警线', '出入库', '供应商'], kpiLabels: ['耗材种类', '低于预警线', '库存总值', '30天出库', '活跃供应商', '仓库点位'], leftTableTitle: '低库存预警', rightTableTitle: '近期库存变动' },
    audits: { subTabs: ['盘点任务', '扫码盘点', '调拨物流'], kpiLabels: ['当前盘点', '已核验', '缺失/待查', '完成度', '在途调拨', '已签收'], leftTableTitle: '总部Q4盘点', rightTableTitle: '分支物流追踪' },
    reports: { subTabs: ['折旧台账', 'TCO分析', '软件许可', 'CSV / JSON'], kpiLabels: ['资产原值', '资产净值', '累计折旧', '维保支出', '年费许可', 'CSV导出'], leftTableTitle: '折旧汇总', rightTableTitle: '即将到期许可' },
  },
  valueCards: [
    { from: '邮件沟通', to: '自动流转', title: '申请即刻推进，不再积压。', desc: '员工提交的设备、耗材和报修申请，一键审批即可转为领用或维保记录。' },
    { from: 'Excel表格', to: '统一中心', title: '所有资产信息集中一次录入。', desc: '序列号、发票PDF、保修到期与领用历史统一保存在同一张资产卡片中。' },
    { from: '纸质单据', to: '电子回执', title: '企业资产记忆完整保留。', desc: '员工离职时名下所有资产一目了然，支持一键批量办理归还入库。' },
    { from: '反复询问', to: '实时可见', title: '无需追问状态，打开即见。', desc: '实时掌握每台设备的持有人、维修进度以及跨分支机构调拨状态。' },
    { from: '突发短缺', to: '提前预警', title: '在问题扩大前及时发现。', desc: '保修即将到期或耗材低于安全库存时，系统自动发送提醒通知。' },
    { from: '手工对账', to: '自动核算', title: '从一线盘点直通财务报表。', desc: 'QR盘点结果、维保费用与折旧台账可随时一键导出为CSV/Excel表格。' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: '运营管理', heading: '端到端全面管理企业资产与库存。', items: [{ slug: 'envanter-yonetimi', title: '资产与库存管理', desc: '资产台账卡片、A4 24联QR打印、发票PDF归档与耗材库存跟踪。' }, { slug: 'fiziksel-sayim', title: 'QR扫码盘点与物流', desc: '摄像头扫码盘点任务、跨分支调拨及物流签收追踪。' }] },
    { id: 'ik', label: '人事与行政', heading: '明确资产领用与员工责任。', items: [{ slug: 'zimmet-tutanagi', title: '领用单与电子签名', desc: '企业Logo PDF领用单、员工电子签收确认及离职一键批量归还。' }] },
    { id: 'finans', label: '财务与会计', heading: '自动核算成本与资产折旧。', items: [{ slug: 'vuk-amortisman', title: '折旧与TCO总成本分析', desc: '资产净值、含维保支出的TCO总成本分析及CSV/Excel台账导出。' }] },
    { id: 'guvenlik', label: '合规与安全', heading: '全方位守护企业核心数据。', items: [{ slug: 'envanter-yonetimi', title: '2FA邮箱验证与权限控制', desc: '6位一次性邮箱验证码、管理员/员工分级权限及完整审计日志。' }, { slug: 'vuk-amortisman', title: '云端备份与分支隔离', desc: '持久化云端数据库、一键JSON全量备份及按分支机构筛选查看。' }] },
  ],
  faqEyebrow: '常见问题',
  faqTitle: '做决定前您需要了解的一切。',
  faqGroups: [
    { id: 'genel', label: '基础问题', items: [{ q: 'VarlıkPro 适合哪些企业使用？', a: '适用于从多分支中小企业到大型集团的各类团队，统一管理电脑、车辆、办公家具、手持终端及办公耗材。' }, { q: '固定资产和消耗品有什么区别？', a: '固定资产拥有唯一序列号、领用记录与折旧周期；消耗品按数量跟踪并设置低库存预警阈值。' }, { q: '数据会永久保存在云端吗？', a: '是的，所有账号、资产、领用记录和系统设置均持久化存储在云端数据库，并支持随时导出JSON全量备份。' }] },
    { id: 'surecler', label: '业务流程', items: [{ q: '可以用手机或笔记本摄像头扫描QR码吗？', a: '可以。系统为每件资产生成QR标签并支持A4 24联打印排版，直接在盘点页面调用摄像头即可扫码核验。' }, { q: '员工离职时如何快速收回资产？', a: '在员工管理页面点击“离职退还”，即可一键将该员工名下所有在用资产批量退回仓库。' }] },
    { id: 'guvenlik', label: '安全与数据', items: [{ q: '登录和注册是如何保护的？', a: '所有登录、新账号注册和密码重置均受发送到注册邮箱的6位一次性验证码（OTP）保护。' }, { q: '同一个邮箱可以注册多个账号吗？', a: '不可以，系统保证每个邮箱地址唯一，自动拦截重复注册。' }] },
  ],
  contactEyebrow: '联系我们',
  contactTitle: '携手开启企业的数字化资产管理之旅。',
  contactSubtitle: '填写表单即可预约多分支机构部署、数据导入或企业演示。',
  contactFullName: '姓名 *',
  contactCompany: '公司名称 *',
  contactEmail: '企业邮箱 *',
  contactMessage: '您目前管理多少项资产与分支机构？',
  contactKvkkLink: '隐私与数据保护政策',
  contactKvkkText: '我同意按此政策与我联系。',
  contactSending: '发送中...',
  contactSubmit: '提交咨询',
  footerDesc: '企业级固定资产、领用单据、QR盘点、耗材库存与折旧管理平台。',
  footerRights: 'VarlıkPro. 保留所有权利。',
  footerPages: '页面',
  footerAccount: '账户',
  footerStandards: '标准',
  footerAssetMgmt: '资产管理',
  footerPrivacy: '隐私政策',
  footerTerms: '使用条款',
  footerCreateAccount: '创建账户',
  footerLocation: '伊斯坦布尔，土耳其',
};

const DE_COPY: LandingCopy = {
  heroTabs: { overview: 'Übersicht', assets: 'Anlagen', assignments: 'Übergaben', inventory: 'Lager', audits: 'Inventur', reports: 'Abschreibung' },
  heroMore: 'und vieles mehr…',
  heroLive: 'Live',
  heroOpenPanel: 'Panel öffnen →',
  heroLogin: 'Anmelden →',
  chart1Title: 'Monatliche Investitionen',
  chart2Title: 'Übergabe- & Wartungstrend',
  kpiSets: {
    overview: { subTabs: ['Dashboard', 'Anlagen', 'Übergaben', 'Lager', 'Inventur', 'Abschreibung'], kpiLabels: ['Nettobuchwert', 'Bruttoeinkauf', 'Zugewiesen', 'Auf Lager', 'Im Service', 'Kritischer Bestand'], leftTableTitle: 'Hochwertige Anlagen', rightTableTitle: 'Letzte Übergaben' },
    assets: { subTabs: ['Alle Einträge', 'IT & Computer', 'Mobilgeräte', 'Fuhrpark', 'QR-Druck'], kpiLabels: ['Anlagen gesamt', 'IT & Computer', 'Mobilgeräte', 'Fuhrpark & Möbel', 'Rechnungsarchiv', 'QR-etikettiert'], leftTableTitle: 'Anlagenverzeichnis', rightTableTitle: 'Garantie & Lieferanten' },
    assignments: { subTabs: ['Aktive Übergaben', 'Ausstehend', 'PDF-Belege', 'Rückgaben'], kpiLabels: ['Aktive Übergaben', 'Bestätigt', 'Ausstehend', 'Zurückgegeben', 'PDF-Belege', 'Auslastung'], leftTableTitle: 'Aktive Übergaben', rightTableTitle: 'Nach Abteilung' },
    inventory: { subTabs: ['Lagerkarten', 'Mindestbestand', 'Ein- / Ausgang', 'Lieferanten'], kpiLabels: ['Verbrauchsartikel', 'Unter Schwellenwert', 'Lagerwert', '30-Tage-Abgang', 'Lieferanten', 'Standorte'], leftTableTitle: 'Bestandswarnungen', rightTableTitle: 'Lagerbewegungen' },
    audits: { subTabs: ['Zählungen', 'QR-Kamera-Scan', 'Sendungen'], kpiLabels: ['Aktive Zählung', 'Verifiziert', 'Fehlend / Prüfung', 'Fortschritt', 'Unterwegs', 'Zugestellt'], leftTableTitle: 'Q4-Inventur Zentrale', rightTableTitle: 'Filial-Sendungen' },
    reports: { subTabs: ['Abschreibung', 'TCO-Analyse', 'Softwarelizenzen', 'CSV / JSON'], kpiLabels: ['Bruttoportfolio', 'Nettobuchwert', 'Kum. Abschreibung', 'Wartungskosten', 'Jahreslizenzen', 'CSV-Export'], leftTableTitle: 'Abschreibungsübersicht', rightTableTitle: 'Lizenzen' },
  },
  valueCards: [
    { from: 'E-Mail', to: 'Workflow', title: 'Anfragen stocken nie, sie laufen.', desc: 'Hardware-, Material- und Reparaturanfragen werden mit einer Freigabe zur Übergabe oder Wartung.' },
    { from: 'Excel', to: 'Zentrale', title: 'Alle Infos an einem Ort.', desc: 'Seriennummern, Rechnungs-PDFs, Garantie und Verlauf auf einer einzigen Anlagenkarte.' },
    { from: 'Papier', to: 'Digitalbeleg', title: 'Wissen bleibt im Unternehmen.', desc: 'Bei Austritt werden alle zugewiesenen Geräte angezeigt und mit einem Klick zurückgenommen.' },
    { from: 'Nachfragen', to: 'Sehen', title: 'Nicht fragen – live sehen.', desc: 'Verfolgen Sie in Echtzeit, wer welches Gerät hat, was im Service oder unterwegs ist.' },
    { from: 'Überraschung', to: 'Frühwarnung', title: 'Probleme vorab erkennen.', desc: 'Ablaufende Garantien und niedrige Lagerbestände erzeugen automatische Warnungen.' },
    { from: 'Manuell', to: 'Automatisch', title: 'Ein Fluss bis zur Buchhaltung.', desc: 'QR-Inventurergebnisse, Servicekosten und Abschreibungen sofort als CSV/Excel exportieren.' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: 'Betrieb', heading: 'Verwalten Sie Ihr gesamtes Inventar durchgängig.', items: [{ slug: 'envanter-yonetimi', title: 'Anlagen- & Bestandsverwaltung', desc: 'Anlagenkarten, 24er-A4-QR-Druck, Rechnungsarchiv und Verbrauchsmaterial.' }, { slug: 'fiziksel-sayim', title: 'QR-Inventur & Logistik', desc: 'Kamera-QR-Zählungen, Filialtransfers und Sendungsverfolgung.' }] },
    { id: 'ik', label: 'Personal', heading: 'Klare Verantwortlichkeiten bei Übergaben.', items: [{ slug: 'zimmet-tutanagi', title: 'Übergabe & Protokolle', desc: 'PDF-Protokolle mit Firmenlogo, digitale Signatur und Sammelrückgabe.' }] },
    { id: 'finans', label: 'Finanzen', heading: 'Kosten und Abschreibungen automatisch berechnen.', items: [{ slug: 'vuk-amortisman', title: 'Abschreibung & TCO', desc: 'Nettobuchwert, Gesamtkosten inkl. Wartung und CSV/Excel-Export.' }] },
    { id: 'guvenlik', label: 'Sicherheit', heading: 'Schützen Sie Ihre Unternehmensdaten.', items: [{ slug: 'envanter-yonetimi', title: '2FA E-Mail-OTP & Rollen', desc: '6-stellige Einmalcodes, Admin-/Mitarbeiterrollen und Audit-Protokoll.' }, { slug: 'vuk-amortisman', title: 'Cloud-Backup & Filialen', desc: 'Persistente Cloud-Datenbank, JSON-Backup per Klick und Filialfilter.' }] },
  ],
  faqEyebrow: 'HÄUFIGE FRAGEN',
  faqTitle: 'Alles, was Sie vorab wissen sollten.',
  faqGroups: [
    { id: 'genel', label: 'Allgemein', items: [{ q: 'Für welche Unternehmen ist VarlıkPro geeignet?', a: 'Für KMU mit mehreren Standorten bis hin zu Großunternehmen, die IT, Fahrzeuge, Möbel und Verbrauchsmaterial verwalten.' }, { q: 'Was ist der Unterschied zwischen Anlage und Verbrauchsmaterial?', a: 'Anlagen haben Seriennummern, Übergaben und Abschreibungen. Verbrauchsmaterial wird nach Stückzahl mit Mindestbestand verfolgt.' }, { q: 'Werden Daten dauerhaft in der Cloud gespeichert?', a: 'Ja. Alle Konten, Anlagen und Einstellungen liegen sicher in der Cloud und lassen sich jederzeit als JSON sichern.' }] },
    { id: 'surecler', label: 'Prozesse', items: [{ q: 'Können QR-Codes per Smartphone oder Laptop gescannt werden?', a: 'Ja. Das System erstellt QR-Etiketten und A4-Bögen (24 Stück) für den sofortigen Kamera-Scan.' }, { q: 'Wie erfolgt die Rückgabe bei Mitarbeiteraustritt?', a: 'Mit einem Klick auf der Personalseite werden alle aktiven Geräte zurück ins Lager gebucht.' }] },
    { id: 'guvenlik', label: 'Sicherheit', items: [{ q: 'Wie sind Login und Registrierung geschützt?', a: 'Jede Anmeldung, Registrierung und Passwortzurücksetzung wird per 6-stelligem E-Mail-OTP geschützt.' }, { q: 'Sind doppelte E-Mail-Adressen möglich?', a: 'Nein. Jede E-Mail-Adresse ist eindeutig und Mehrfachregistrierungen werden blockiert.' }] },
  ],
  contactEyebrow: 'KONTAKT',
  contactTitle: 'Starten wir gemeinsam die digitale Transformation.',
  contactSubtitle: 'Füllen Sie das Formular für Multi-Filial-Setups oder eine Live-Präsentation aus.',
  contactFullName: 'Vollständiger Name *',
  contactCompany: 'Firmenname *',
  contactEmail: 'Geschäftliche E-Mail *',
  contactMessage: 'Wie viele Anlagen und Standorte verwalten Sie?',
  contactKvkkLink: 'Datenschutzerklärung',
  contactKvkkText: 'Ich stimme der Kontaktaufnahme gemäß dieser Richtlinie zu.',
  contactSending: 'Wird gesendet...',
  contactSubmit: 'Anfrage senden',
  footerDesc: 'Unternehmensplattform für Anlagen, Übergaben, QR-Inventur, Verbrauchsmaterial und Abschreibungen.',
  footerRights: 'VarlıkPro. Alle Rechte vorbehalten.',
  footerPages: 'SEITEN',
  footerAccount: 'KONTO',
  footerStandards: 'STANDARDS',
  footerAssetMgmt: 'Anlagenverwaltung',
  footerPrivacy: 'Datenschutz',
  footerTerms: 'Nutzungsbedingungen',
  footerCreateAccount: 'Konto erstellen',
  footerLocation: 'Istanbul, Türkei',
};

const FR_COPY: LandingCopy = {
  ...EN_COPY,
  heroTabs: { overview: 'Aperçu', assets: 'Actifs', assignments: 'Gardes', inventory: 'Stock', audits: 'Audit QR', reports: 'Amortissement' },
  heroMore: 'et bien plus…',
  heroLive: 'En direct',
  heroOpenPanel: 'Ouvrir le Panel →',
  heroLogin: 'Connexion →',
  chart1Title: 'Investissement Mensuel',
  chart2Title: 'Tendance Garde & Maintenance',
  kpiSets: {
    overview: { subTabs: ['Tableau', 'Actifs', 'Gardes', 'Stock', 'Audit', 'Amortissement'], kpiLabels: ['Valeur Nette', 'Achat Brut', 'Actifs Assignés', 'En Stock', 'En Service', 'Stock Critique'], leftTableTitle: 'Actifs Majeurs', rightTableTitle: 'Activité Récente' },
    assets: { subTabs: ['Tous', 'Informatique', 'Mobiles', 'Flotte', 'Impression QR'], kpiLabels: ['Total Actifs', 'Informatique', 'Terminaux', 'Flotte & Mobilier', 'Factures', 'Étiquetés QR'], leftTableTitle: 'Registre des Actifs', rightTableTitle: 'Garantie & Fournisseurs' },
    assignments: { subTabs: ['Gardes Actives', 'En Attente', 'Reçus PDF', 'Retours'], kpiLabels: ['Gardes Actives', 'Confirmées', 'En Attente', 'Retournées', 'Reçus PDF', 'Utilisation'], leftTableTitle: 'Gardes Actives', rightTableTitle: 'Par Département' },
    inventory: { subTabs: ['Fiches Stock', 'Seuil Critique', 'Entrées/Sorties', 'Fournisseurs'], kpiLabels: ['Articles', 'Sous le Seuil', 'Valeur Stock', 'Sorties 30j', 'Fournisseurs', 'Entrepôts'], leftTableTitle: 'Alertes Stock', rightTableTitle: 'Mouvements Récents' },
    audits: { subTabs: ['Sessions', 'Scan Caméra', 'Expéditions'], kpiLabels: ['Audit Actif', 'Vérifiés', 'Manquants', 'Avancement', 'En Transit', 'Livrés'], leftTableTitle: 'Audit Q4 Siège', rightTableTitle: 'Suivi Colis' },
    reports: { subTabs: ['Amortissement', 'Analyse TCO', 'Licences', 'CSV / JSON'], kpiLabels: ['Portefeuille Brut', 'Valeur Nette', 'Amort. Cumulé', 'Maintenance', 'Licences/an', 'Export CSV'], leftTableTitle: 'Résumé Amortissement', rightTableTitle: 'Renouvellements' },
  },
  valueCards: [
    { from: 'E-mail', to: 'Workflow', title: 'Les demandes avancent sans attendre.', desc: 'Les demandes de matériel ou de réparation deviennent des fiches en une validation.' },
    { from: 'Excel', to: 'Centre Unique', title: 'Chaque donnée au même endroit.', desc: 'Numéros de série, factures PDF, garanties et historique réunis sur une fiche.' },
    { from: 'Papier', to: 'Reçu Numérique', title: 'La mémoire reste dans l’entreprise.', desc: 'Lors d’un départ, tous les actifs assignés sont restitués en un clic.' },
    { from: 'Demander', to: 'Voir', title: 'Ne demandez plus, visualisez.', desc: 'Suivez en temps réel qui détient chaque appareil ou ce qui est en transit.' },
    { from: 'Surprises', to: 'Alertes', title: 'Anticipez avant la panne.', desc: 'Garanties expirantes et stocks bas déclenchent des alertes automatiques.' },
    { from: 'Manuel', to: 'Automatisé', title: 'Du terrain à la comptabilité.', desc: 'Audits QR, coûts de service et tableaux d’amortissement exportés en CSV/Excel.' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: 'Opérations', heading: 'Gérez tout votre inventaire de bout en bout.', items: [{ slug: 'envanter-yonetimi', title: 'Gestion des Actifs & Stocks', desc: 'Fiches d’actifs, impression 24 QR, archive PDF et suivi des consommables.' }, { slug: 'fiziksel-sayim', title: 'Audit QR & Logistique', desc: 'Sessions d’audit par caméra, transferts entre sites et suivi colis.' }] },
    { id: 'ik', label: 'Ressources Humaines', heading: 'Clarifiez la responsabilité des équipements.', items: [{ slug: 'zimmet-tutanagi', title: 'Gardes & Reçus PDF', desc: 'Formulaires PDF avec logo, signature numérique et retour groupé.' }] },
    { id: 'finans', label: 'Finance & Compta', heading: 'Automatisez coûts et amortissements.', items: [{ slug: 'vuk-amortisman', title: 'Amortissement & TCO', desc: 'Valeur nette comptable, coût total et export CSV/Excel.' }] },
    { id: 'guvenlik', label: 'Sécurité', heading: 'Protégez les données de l’entreprise.', items: [{ slug: 'envanter-yonetimi', title: '2FA OTP & Contrôle d’accès', desc: 'Code e-mail à 6 chiffres, rôles Admin/Personnel et piste d’audit.' }, { slug: 'vuk-amortisman', title: 'Sauvegarde Cloud', desc: 'Base cloud persistante, export JSON en un clic et filtres par site.' }] },
  ],
  faqEyebrow: 'QUESTIONS FRÉQUENTES',
  faqTitle: 'Tout ce que vous devez savoir avant de décider.',
  faqGroups: [
    { id: 'genel', label: 'Général', items: [{ q: 'À quelles entreprises s’adresse VarlıkPro ?', a: 'Des PME multi-sites aux grands groupes gérant informatique, véhicules, mobilier et consommables.' }, { q: 'Quelle différence entre actif fixe et consommable ?', a: 'Les actifs fixes ont un numéro de série et un amortissement ; les consommables sont suivis par quantité.' }, { q: 'Les données sont-elles conservées dans le cloud ?', a: 'Oui, toutes les données sont stockées durablement avec sauvegarde JSON à tout moment.' }] },
    { id: 'surecler', label: 'Processus', items: [{ q: 'Peut-on scanner les QR codes avec un téléphone ?', a: 'Oui, le système génère des planches A4 de 24 étiquettes QR prêtes pour le scan caméra.' }, { q: 'Comment récupérer les actifs lors d’un départ ?', a: 'Un clic sur la fiche employé permet de restituer tous ses équipements au dépôt.' }] },
    { id: 'guvenlik', label: 'Sécurité', items: [{ q: 'Comment sont protégées les connexions ?', a: 'Chaque connexion et inscription est protégée par un code OTP à 6 chiffres envoyé par e-mail.' }, { q: 'Peut-on créer deux comptes avec le même e-mail ?', a: 'Non, chaque adresse e-mail est unique dans le système.' }] },
  ],
  contactEyebrow: 'CONTACTEZ-NOUS',
  contactTitle: 'Commençons ensemble la transformation numérique de votre entreprise.',
  contactSubtitle: 'Remplissez le formulaire pour une configuration multi-sites ou une démonstration.',
  contactFullName: 'Nom complet *',
  contactCompany: 'Nom de l’entreprise *',
  contactEmail: 'E-mail professionnel *',
  contactMessage: 'Combien d’actifs et de sites gérez-vous ?',
  contactKvkkLink: 'Politique de confidentialité',
  contactKvkkText: 'J’accepte d’être contacté conformément à cette politique.',
  contactSending: 'Envoi en cours...',
  contactSubmit: 'Envoyer la demande',
  footerDesc: 'Plateforme d’entreprise pour la gestion des actifs, gardes, audits QR, stocks et amortissements.',
  footerRights: 'VarlıkPro. Tous droits réservés.',
  footerPages: 'PAGES',
  footerAccount: 'COMPTE',
  footerStandards: 'NORMES',
  footerAssetMgmt: 'Gestion des Actifs',
  footerPrivacy: 'Confidentialité',
  footerTerms: 'Conditions d’utilisation',
  footerCreateAccount: 'Créer un compte',
  footerLocation: 'Istanbul, Turquie',
};

const ES_COPY: LandingCopy = {
  ...EN_COPY,
  heroTabs: { overview: 'Resumen', assets: 'Activos', assignments: 'Custodia', inventory: 'Stock', audits: 'Auditoría QR', reports: 'Depreciación' },
  heroMore: 'y mucho más…',
  heroLive: 'En vivo',
  heroOpenPanel: 'Abrir Panel →',
  heroLogin: 'Iniciar Sesión →',
  chart1Title: 'Inversión Mensual en Activos',
  chart2Title: 'Tendencia de Custodia y Mantenimiento',
  valueCards: [
    { from: 'Correo', to: 'Flujo', title: 'Las solicitudes avanzan sin trabas.', desc: 'Peticiones de hardware, insumos y fallas se convierten en custodia o mantenimiento con un clic.' },
    { from: 'Excel', to: 'Centro Único', title: 'Toda la información en un solo lugar.', desc: 'Números de serie, facturas PDF, garantías e historial reunidos en una ficha.' },
    { from: 'Papel', to: 'Acta Digital', title: 'El control queda en la empresa.', desc: 'Al salir un empleado, todos sus activos se devuelven al almacén en un solo clic.' },
    { from: 'Preguntar', to: 'Ver', title: 'No preguntes el estado, míralo.', desc: 'Supervisa en tiempo real quién tiene cada equipo o qué está en reparación.' },
    { from: 'Sorpresas', to: 'Alertas', title: 'Detecta problemas a tiempo.', desc: 'Garantías por vencer y stock bajo generan avisos automáticos.' },
    { from: 'Manual', to: 'Automático', title: 'Del campo a contabilidad.', desc: 'Resultados QR, costos de servicio y depreciación listos para exportar a CSV/Excel.' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: 'Operaciones', heading: 'Gestiona todo tu inventario de principio a fin.', items: [{ slug: 'envanter-yonetimi', title: 'Gestión de Activos y Stock', desc: 'Fichas de activos, impresión de 24 QR, archivo PDF y control de consumibles.' }, { slug: 'fiziksel-sayim', title: 'Auditoría QR y Logística', desc: 'Sesiones con cámara QR, traslados entre sucursales y seguimiento de envíos.' }] },
    { id: 'ik', label: 'Personas', heading: 'Clarifica la responsabilidad de cada equipo.', items: [{ slug: 'zimmet-tutanagi', title: 'Custodia y Actas PDF', desc: 'Actas PDF con logotipo, firma digital y devolución masiva.' }] },
    { id: 'finans', label: 'Finanzas', heading: 'Automatiza costos y depreciación.', items: [{ slug: 'vuk-amortisman', title: 'Depreciación y TCO', desc: 'Valor neto en libros, costo total de propiedad y exportación CSV/Excel.' }] },
    { id: 'guvenlik', label: 'Seguridad', heading: 'Protege los datos corporativos.', items: [{ slug: 'envanter-yonetimi', title: '2FA OTP y Roles', desc: 'Código de 6 dígitos por correo, roles Admin/Personal y registro de auditoría.' }, { slug: 'vuk-amortisman', title: 'Respaldo en la Nube', desc: 'Base en la nube persistente, copia JSON en un clic y filtro por sucursal.' }] },
  ],
  faqEyebrow: 'PREGUNTAS FRECUENTES',
  faqTitle: 'Todo lo que necesita saber antes de decidir.',
  contactEyebrow: 'CONTÁCTENOS',
  contactTitle: 'Comencemos juntos la transformación digital de su empresa.',
  contactSubtitle: 'Complete el formulario para configuraciones multisucursal o una demostración.',
  contactFullName: 'Nombre completo *',
  contactCompany: 'Nombre de la empresa *',
  contactEmail: 'Correo corporativo *',
  contactMessage: '¿Cuántos activos y sucursales gestiona?',
  contactKvkkLink: 'Política de Privacidad',
  contactKvkkText: 'Acepto ser contactado bajo esta política.',
  contactSending: 'Enviando...',
  contactSubmit: 'Enviar Solicitud',
  footerDesc: 'Plataforma empresarial de activos fijos, custodia, auditoría QR, consumibles y depreciación.',
  footerRights: 'VarlıkPro. Todos los derechos reservados.',
  footerPages: 'PÁGINAS',
  footerAccount: 'CUENTA',
  footerStandards: 'ESTÁNDARES',
  footerAssetMgmt: 'Gestión de Activos',
  footerPrivacy: 'Privacidad',
  footerTerms: 'Términos de uso',
  footerCreateAccount: 'Crear Cuenta',
  footerLocation: 'Estambul, Turquía',
};

const RU_COPY: LandingCopy = {
  ...EN_COPY,
  heroTabs: { overview: 'Обзор', assets: 'Активы', assignments: 'Выдача', inventory: 'Склад', audits: 'QR-инвентаризация', reports: 'Амортизация' },
  heroMore: 'и многое другое…',
  heroLive: 'Онлайн',
  heroOpenPanel: 'Открыть панель →',
  heroLogin: 'Войти →',
  chart1Title: 'Ежемесячные инвестиции',
  chart2Title: 'Динамика выдачи и сервиса',
  kpiSets: {
    overview: { subTabs: ['Сводка', 'Активы', 'Выдача', 'Склад', 'Ревизия', 'Амортизация'], kpiLabels: ['Остаточная стоимость', 'Валовая покупка', 'Выдано', 'На складе', 'В сервисе', 'Критический остаток'], leftTableTitle: 'Ценные активы', rightTableTitle: 'Последние операции' },
    assets: { subTabs: ['Все записи', 'Компьютеры и ИТ', 'Мобильные', 'Автопарк', 'Печать QR'], kpiLabels: ['Всего активов', 'ИТ-техника', 'Терминалы', 'Транспорт и мебель', 'Счета PDF', 'С QR-меткой'], leftTableTitle: 'Реестр активов', rightTableTitle: 'Гарантия и поставщики' },
    assignments: { subTabs: ['Активные выдачи', 'Ожидают', 'Акты PDF', 'Возвраты'], kpiLabels: ['Активных выдач', 'Подтверждено', 'Ожидает', 'Возвращено', 'PDF-акты', 'Загрузка'], leftTableTitle: 'Активные выдачи', rightTableTitle: 'По отделам' },
    inventory: { subTabs: ['Карточки', 'Минимум', 'Приход / Расход', 'Поставщики'], kpiLabels: ['Позиции', 'Ниже нормы', 'Стоимость склада', 'Расход за 30д', 'Поставщики', 'Филиалы'], leftTableTitle: 'Критические остатки', rightTableTitle: 'Движение склада' },
    audits: { subTabs: ['Сессии', 'Скан камерой', 'Доставка'], kpiLabels: ['Активная ревизия', 'Проверено', 'Недостача', 'Готовность', 'В пути', 'Доставлено'], leftTableTitle: 'Ревизия Q4', rightTableTitle: 'Отслеживание грузов' },
    reports: { subTabs: ['Амортизация', 'Анализ TCO', 'Лицензии ПО', 'CSV / JSON'], kpiLabels: ['Портфель', 'Остаточная ст.', 'Износ', 'Сервис', 'Лицензии/год', 'CSV-отчёт'], leftTableTitle: 'Сводка амортизации', rightTableTitle: 'Продление лицензий' },
  },
  valueCards: [
    { from: 'Почта', to: 'Процесс', title: 'Заявки не зависают, а решаются.', desc: 'Запросы на технику, расходники и ремонт одним одобрением превращаются в выдачу или сервис.' },
    { from: 'Excel', to: 'Единый центр', title: 'Вся информация в одном месте.', desc: 'Серийный номер, PDF-счёт, гарантия и история выдач хранятся в одной карточке актива.' },
    { from: 'Бумага', to: 'Цифровой акт', title: 'Контроль остаётся в компании.', desc: 'При увольнении сотрудника все выданные активы возвращаются на склад в один клик.' },
    { from: 'Вопросы', to: 'Наглядность', title: 'Не спрашивайте статус — смотрите.', desc: 'В реальном времени видно, у кого какое устройство, что в ремонте или в пути.' },
    { from: 'Сюрпризы', to: 'Уведомления', title: 'Предотвращайте проблемы заранее.', desc: 'Истекающая гарантия и низкий остаток автоматически формируют предупреждения.' },
    { from: 'Вручную', to: 'Автоматизация', title: 'Прямой поток в бухгалтерию.', desc: 'Итоги QR-ревизии, затраты на ремонт и амортизация выгружаются в CSV/Excel.' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: 'Операции', heading: 'Управляйте всем инвентарём от начала до конца.', items: [{ slug: 'envanter-yonetimi', title: 'Учёт активов и склада', desc: 'Карточки активов, печать 24 QR на A4, архив счетов PDF и контроль расходников.' }, { slug: 'fiziksel-sayim', title: 'QR-инвентаризация и логистика', desc: 'Сканирование камерой, переводы между филиалами и отслеживание посылок.' }] },
    { id: 'ik', label: 'Персонал', heading: 'Прозрачная ответственность сотрудников.', items: [{ slug: 'zimmet-tutanagi', title: 'Выдача и акты PDF', desc: 'Фирменные PDF-акты, цифровая подпись и массовый возврат при увольнении.' }] },
    { id: 'finans', label: 'Финансы', heading: 'Автоматический расчёт затрат и амортизации.', items: [{ slug: 'vuk-amortisman', title: 'Амортизация и TCO', desc: 'Остаточная стоимость, полная стоимость владения и экспорт CSV/Excel.' }] },
    { id: 'guvenlik', label: 'Безопасность', heading: 'Надёжная защита корпоративных данных.', items: [{ slug: 'envanter-yonetimi', title: '2FA OTP и роли доступа', desc: '6-значный код на e-mail, роли Администратор/Сотрудник и журнал аудита.' }, { slug: 'vuk-amortisman', title: 'Облачное резервирование', desc: 'Постоянная облачная БД, JSON-бэкап в один клик и фильтр по филиалам.' }] },
  ],
  faqEyebrow: 'ЧАСТЫЕ ВОПРОСЫ',
  faqTitle: 'Всё, что нужно знать перед принятием решения.',
  faqGroups: [
    { id: 'genel', label: 'Общие', items: [{ q: 'Для каких компаний подходит VarlıkPro?', a: 'От небольших компаний с филиалами до крупных предприятий, управляющих ИТ-парком, авто, мебелью и расходниками.' }, { q: 'В чём разница между основными средствами и расходниками?', a: 'Основные средства имеют серийный номер и амортизацию, а расходники учитываются по количеству и минимальному остатку.' }, { q: 'Данные хранятся в облаке постоянно?', a: 'Да, все учётные записи, активы и настройки надёжно хранятся в облаке с возможностью JSON-экспорта.' }] },
    { id: 'surecler', label: 'Процессы', items: [{ q: 'Можно ли сканировать QR-коды камерой телефона или ноутбука?', a: 'Да, система создаёт QR-этикетки и листы A4 (24 шт.) для мгновенного сканирования камерой.' }, { q: 'Как возвращаются активы при увольнении?', a: 'Одним нажатием на странице персонала все активные активы возвращаются на склад.' }] },
    { id: 'guvenlik', label: 'Безопасность', items: [{ q: 'Как защищены вход и регистрация?', a: 'Вход, регистрация и сброс пароля защищены одноразовым 6-значным кодом (OTP) на e-mail.' }, { q: 'Можно ли создать два аккаунта на один e-mail?', a: 'Нет, каждый адрес уникален, повторная регистрация блокируется.' }] },
  ],
  contactEyebrow: 'СВЯЗАТЬСЯ С НАМИ',
  contactTitle: 'Начнём цифровую трансформацию вашей компании вместе.',
  contactSubtitle: 'Заполните форму для настройки филиалов, импорта инвентаря или презентации.',
  contactFullName: 'ФИО *',
  contactCompany: 'Название компании *',
  contactEmail: 'Корпоративный e-mail *',
  contactMessage: 'Сколько активов и филиалов вы ведёте?',
  contactKvkkLink: 'Политика конфиденциальности',
  contactKvkkText: 'Я согласен на связь в соответствии с данной политикой.',
  contactSending: 'Отправка...',
  contactSubmit: 'Отправить запрос',
  footerDesc: 'Корпоративная платформа учёта основных средств, выдачи, QR-инвентаризации, склада и амортизации.',
  footerRights: 'VarlıkPro. Все права защищены.',
  footerPages: 'СТРАНИЦЫ',
  footerAccount: 'АККАУНТ',
  footerStandards: 'СТАНДАРТЫ',
  footerAssetMgmt: 'Управление активами',
  footerPrivacy: 'Конфиденциальность',
  footerTerms: 'Условия использования',
  footerCreateAccount: 'Создать аккаунт',
  footerLocation: 'Стамбул, Турция',
};

const JA_COPY: LandingCopy = {
  ...EN_COPY,
  heroTabs: { overview: '概要', assets: '固定資産', assignments: '貸与管理', inventory: '在庫・消耗品', audits: 'QR棚卸', reports: '減価償却' },
  heroMore: 'その他多数…',
  heroLive: 'ライブ',
  heroOpenPanel: 'パネルを開く →',
  heroLogin: 'ログイン →',
  chart1Title: '月間資産投資額',
  chart2Title: '貸与・保守トレンド',
  valueCards: [
    { from: 'メール', to: 'ワークフロー', title: '申請は止まらず即座に進行。', desc: '端末・消耗品・修理依頼は1回の承認で貸与または保守記録へ変換されます。' },
    { from: 'Excel', to: '一元管理', title: 'すべての情報を1か所に集約。', desc: 'シリアル番号、請求書PDF、保証期限、貸与履歴を1つの資産カードで管理。' },
    { from: '紙面', to: '電子受領書', title: '退職時も資産情報を確実に回収。', desc: '退職時に保有中の全資産を一覧表示し、ワンクリックで一括返却できます。' },
    { from: '口頭確認', to: '可視化', title: '聞かずにリアルタイムで把握。', desc: '誰がどの端末を持ち、何が修理中・輸送中かをライブ画面で確認できます。' },
    { from: '突発不足', to: '事前アラート', title: '問題が大きくなる前に検知。', desc: '保証期限切れや消耗品の在庫不足を自動通知でお知らせします。' },
    { from: '手作業', to: '自動連携', title: '現場の棚卸から経理まで直結。', desc: 'QR棚卸結果、保守費用、減価償却表をCSV/Excelで即座に出力できます。' },
  ],
  moduleGroups: [
    { id: 'operasyon', label: '運用管理', heading: '資産と在庫をエンドツーエンドで管理。', items: [{ slug: 'envanter-yonetimi', title: '資産・在庫管理', desc: '資産台帳、A4 24面QR印刷、請求書PDF保管、消耗品在庫追跡。' }, { slug: 'fiziksel-sayim', title: 'QR棚卸・拠点間配送', desc: 'カメラによるQR棚卸セッション、拠点間移動、配送追跡。' }] },
    { id: 'ik', label: '人事・労務', heading: '貸与と従業員の責任を明確化。', items: [{ slug: 'zimmet-tutanagi', title: '貸与・電子署名管理', desc: '社名ロゴ入りPDF貸与証、電子サイン承認、退職時一括返却。' }] },
    { id: 'finans', label: '財務・経理', heading: 'コストと減価償却を自動計算。', items: [{ slug: 'vuk-amortisman', title: '減価償却・TCO分析', desc: '帳簿価額、保守費を含むTCO分析、CSV/Excel台帳エクスポート。' }] },
    { id: 'guvenlik', label: '法務・セキュリティ', heading: '企業データを安全に保護。', items: [{ slug: 'envanter-yonetimi', title: '2FAメールOTP・権限管理', desc: '6桁のワンタイムメール認証、管理者/スタッフ権限、監査ログ。' }, { slug: 'vuk-amortisman', title: 'クラウドバックアップ', desc: '永続クラウドDB、ワンクリックJSONバックアップ、拠点別フィルタ。' }] },
  ],
  faqEyebrow: 'よくある質問',
  faqTitle: '導入前に知っておきたいポイント。',
  contactEyebrow: 'お問い合わせ',
  contactTitle: '企業の資産管理DXを一緒に始めましょう。',
  contactSubtitle: '複数拠点の導入、データ移行、デモのご依頼はこちらからお問い合わせください。',
  contactFullName: 'お名前 *',
  contactCompany: '会社名 *',
  contactEmail: '法人メールアドレス *',
  contactMessage: '管理予定の資産数と拠点数をお知らせください。',
  contactKvkkLink: 'プライバシーポリシー',
  contactKvkkText: '本ポリシーに基づく連絡に同意します。',
  contactSending: '送信中...',
  contactSubmit: '問い合わせを送信',
  footerDesc: '固定資産、貸与、QR棚卸、消耗品在庫、減価償却を一元管理する法人向けプラットフォーム。',
  footerRights: 'VarlıkPro. All rights reserved.',
  footerPages: 'ページ',
  footerAccount: 'アカウント',
  footerStandards: '準拠規格',
  footerAssetMgmt: '資産管理',
  footerPrivacy: 'プライバシー',
  footerTerms: '利用規約',
  footerCreateAccount: 'アカウント作成',
  footerLocation: 'イスタンブール・トルコ',
};

const IT_COPY: LandingCopy = { ...ES_COPY, heroTabs: { overview: 'Panoramica', assets: 'Cespiti', assignments: 'Affidamenti', inventory: 'Magazzino', audits: 'Audit QR', reports: 'Ammortamento' }, heroMore: 'e molto altro…', heroLive: 'Dal vivo', heroOpenPanel: 'Apri Pannello →', heroLogin: 'Accedi →', chart1Title: 'Investimento Mensile Asset', chart2Title: 'Trend Affidamenti & Manutenzione', faqEyebrow: 'DOMANDE FREQUENTI', faqTitle: 'Tutto ciò che devi sapere prima di decidere.', contactEyebrow: 'CONTATTACI', contactTitle: 'Iniziamo insieme il percorso digitale della tua azienda.', contactSubtitle: 'Compila il modulo per configurazioni multi-sede o una demo personalizzata.', contactFullName: 'Nome e Cognome *', contactCompany: 'Nome Azienda *', contactEmail: 'Email Aziendale *', contactMessage: 'Quanti beni e sedi gestisci?', contactKvkkLink: 'Informativa sulla Privacy', contactKvkkText: 'Acconsento ad essere contattato secondo questa informativa.', contactSending: 'Invio in corso...', contactSubmit: 'Invia Richiesta', footerDesc: 'Piattaforma aziendale per gestione cespiti, affidamenti, audit QR, consumabili e ammortamenti.', footerRights: 'VarlıkPro. Tutti i diritti riservati.', footerPages: 'PAGINE', footerAccount: 'ACCOUNT', footerStandards: 'STANDARD', footerAssetMgmt: 'Gestione Asset', footerPrivacy: 'Privacy', footerTerms: 'Termini di utilizzo', footerCreateAccount: 'Crea Account', footerLocation: 'Istanbul, Turchia' };
const PT_COPY: LandingCopy = { ...ES_COPY, heroTabs: { overview: 'Visão Geral', assets: 'Ativos', assignments: 'Custódia', inventory: 'Estoque', audits: 'Auditoria QR', reports: 'Depreciação' }, heroMore: 'e muito mais…', heroLive: 'Ao vivo', heroOpenPanel: 'Abrir Painel →', heroLogin: 'Entrar →', chart1Title: 'Investimento Mensal', chart2Title: 'Tendência de Custódia & Manutenção', faqEyebrow: 'PERGUNTAS FREQUENTES', faqTitle: 'Tudo o que você precisa saber antes de decidir.', contactEyebrow: 'FALE CONOSCO', contactTitle: 'Vamos iniciar juntos a transformação digital da sua empresa.', contactSubtitle: 'Preencha o formulário para múltiplas filiais ou uma demonstração corporativa.', contactFullName: 'Nome Completo *', contactCompany: 'Nome da Empresa *', contactEmail: 'E-mail Corporativo *', contactMessage: 'Quantos ativos e filiais você gerencia?', contactKvkkLink: 'Política de Privacidade', contactKvkkText: 'Concordo em ser contatado de acordo com esta política.', contactSending: 'Enviando...', contactSubmit: 'Enviar Solicitação', footerDesc: 'Plataforma corporativa de ativos fixos, custódia, inventário QR, consumíveis e depreciação.', footerRights: 'VarlıkPro. Todos os direitos reservados.', footerPages: 'PÁGINAS', footerAccount: 'CONTA', footerStandards: 'PADRÕES', footerAssetMgmt: 'Gestão de Ativos', footerPrivacy: 'Privacidade', footerTerms: 'Termos de Uso', footerCreateAccount: 'Criar Conta', footerLocation: 'Istambul, Turquia' };
const NL_COPY: LandingCopy = { ...DE_COPY, heroTabs: { overview: 'Overzicht', assets: 'Activa', assignments: 'Overdracht', inventory: 'Voorraad', audits: 'QR-Audit', reports: 'Afschrijving' }, heroMore: 'en nog veel meer…', heroLive: 'Live', heroOpenPanel: 'Open Paneel →', heroLogin: 'Inloggen →', chart1Title: 'Maandelijkse Investering', chart2Title: 'Overdracht & Onderhoud Trend', faqEyebrow: 'VEELGESTELDE VRAGEN', faqTitle: 'Alles wat u moet weten voordat u beslist.', contactEyebrow: 'NEEM CONTACT OP', contactTitle: 'Laten we samen de digitale transformatie van uw bedrijf starten.', contactSubtitle: 'Vul het formulier in voor meerdere vestigingen of een zakelijke demo.', contactFullName: 'Volledige naam *', contactCompany: 'Bedrijfsnaam *', contactEmail: 'Zakelijk e-mailadres *', contactMessage: 'Hoeveel middelen en vestigingen beheert u?', contactKvkkLink: 'Privacybeleid', contactKvkkText: 'Ik ga akkoord met contactopname volgens dit beleid.', contactSending: 'Verzenden...', contactSubmit: 'Aanvraag versturen', footerDesc: 'Enterprise platform voor vaste activa, overdracht, QR-audits, voorraad en afschrijving.', footerRights: 'VarlıkPro. Alle rechten voorbehouden.', footerPages: 'PAGINA’S', footerAccount: 'ACCOUNT', footerStandards: 'STANDAARDEN', footerAssetMgmt: 'Activabeheer', footerPrivacy: 'Privacy', footerTerms: 'Gebruiksvoorwaarden', footerCreateAccount: 'Account aanmaken', footerLocation: 'Istanboel, Turkije' };
const AZ_COPY: LandingCopy = { ...TR_COPY, heroTabs: { overview: 'Ümumi Baxış', assets: 'Əsas Vəsaitlər', assignments: 'Təhvil-Təslim', inventory: 'Sərf & Stok', audits: 'Fiziki Sayım', reports: 'Amortizasiya' }, heroMore: 'və daha çoxu…', heroLive: 'Canlı', heroOpenPanel: 'Paneli Aç →', heroLogin: 'Giriş →', chart1Title: 'Aylıq Aktiv Yatırımı', chart2Title: 'Təhvil & Baxım Trendi', faqEyebrow: 'TEZ-TEZ VERİLƏN SUALLAR', faqTitle: 'Qərar verməzdən əvvəl bilmək istədikləriniz.', contactEyebrow: 'BİZİMLƏ ƏLAQƏ', contactTitle: 'Şirkətinizin rəqəmsal transformasiyasına birlikdə başlayaq.', contactSubtitle: 'Çox filiallı struktur, mövcud inventarın köçürülməsi və ya təqdimat üçün formu doldurun.', contactFullName: 'Ad Soyad *', contactCompany: 'Şirkət Adı *', contactEmail: 'Korporativ E-poçt *', contactMessage: 'Neçə aktiv və filial idarə edirsiniz?', contactKvkkLink: 'Məxfilik Siyasəti', contactKvkkText: 'çərçivəsində əlaqə saxlanılmasını təsdiqləyirəm.', contactSending: 'Göndərilir...', contactSubmit: 'Görüş Tələbi Göndər', footerDesc: 'Korporativ əsas vəsait, təhvil-təslim, fiziki sayım, sərfiyyat stoku və amortizasiya platforması.', footerRights: 'VarlıkPro. Bütün hüquqlar qorunur.', footerPages: 'SƏHİFƏLƏR', footerAccount: 'HESAB', footerStandards: 'STANDARTLAR', footerAssetMgmt: 'İnventar İdarəetməsi', footerPrivacy: 'Məxfilik & KVKK', footerTerms: 'İstifadə Şərtləri', footerCreateAccount: 'Hesab Yarat', footerLocation: 'İstanbul, Türkiyə' };

const COPY_MAP: Record<Lang, LandingCopy> = {
  tr: TR_COPY,
  en: EN_COPY,
  de: DE_COPY,
  fr: FR_COPY,
  es: ES_COPY,
  it: IT_COPY,
  pt: PT_COPY,
  nl: NL_COPY,
  ru: RU_COPY,
  ar: AR_COPY,
  ja: JA_COPY,
  zh: ZH_COPY,
  az: AZ_COPY,
};

export function getLandingCopy(lang: Lang): LandingCopy {
  return COPY_MAP[lang] || EN_COPY;
}
