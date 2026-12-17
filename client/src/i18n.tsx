import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang =
  | 'tr'
  | 'en'
  | 'de'
  | 'fr'
  | 'es'
  | 'it'
  | 'pt'
  | 'nl'
  | 'ru'
  | 'ar'
  | 'ja'
  | 'zh'
  | 'az';

export type LangOption = {
  code: Lang;
  label: string;
  nativeName: string;
  flag: string;
};

export const SUPPORTED_LANGS: LangOption[] = [
  { code: 'tr', label: 'TR', nativeName: 'Türkçe', flag: '🇹🇷' },
  { code: 'en', label: 'EN', nativeName: 'English', flag: '🇬🇧' },
  { code: 'de', label: 'DE', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', label: 'FR', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'es', label: 'ES', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'it', label: 'IT', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', label: 'PT', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'nl', label: 'NL', nativeName: 'Nederlands', flag: '🇳🇱' },
  { code: 'ru', label: 'RU', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'ar', label: 'AR', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'ja', label: 'JA', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'zh', label: 'ZH', nativeName: '中文', flag: '🇨🇳' },
  { code: 'az', label: 'AZ', nativeName: 'Azərbaycan', flag: '🇦🇿' },
];

export type TranslationKeys = {
  navOffer: string;
  navModules: string;
  navFaq: string;
  navContact: string;
  liveDemo: string;
  openPanel: string;
  backToPanel: string;
  signIn: string;
  requestDemo: string;
  lightTheme: string;
  darkTheme: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  openLiveSystem: string;
  exploreModules: string;
  featOtp: string;
  featQr: string;
  featCloud: string;
  offerEyebrow: string;
  offerTitle: string;
  modulesEyebrow: string;
  modulesTitle: string;
  uiLanguage: string;
  uiLanguageDesc: string;
  themeAppearance: string;
  profileSecurity: string;
  profileSecurityDesc: string;
  edit: string;
};

const TRANSLATIONS: Record<Lang, TranslationKeys> = {
  tr: {
    navOffer: 'Ne Sunuyoruz',
    navModules: 'Modüller',
    navFaq: 'SSS',
    navContact: 'İletişim',
    liveDemo: 'Canlı Demo',
    openPanel: 'Panele Dön',
    backToPanel: 'Panele Dön',
    signIn: 'Kullanıcı Girişi',
    requestDemo: 'Demo Talep Edin',
    lightTheme: 'Beyaz Tema',
    darkTheme: 'Koyu Tema',
    heroBadge: 'KURUMSAL ENVANTER VE DEMİRBAŞ PLATFORMU',
    heroTitle: 'Şirket varlıklarınızı tek ekrandan yönetin.',
    heroSubtitle: 'Demirbaş, zimmet tutanağı, QR fiziksel sayım, sarf stok ve VUK amortisman süreçleri tek platformda.',
    openLiveSystem: 'Canlı Sistemi Aç',
    exploreModules: 'Modülleri İnceleyin',
    featOtp: '2FA e-posta doğrulamalı giriş',
    featQr: 'PDF zimmet & 24’lü QR baskı',
    featCloud: 'Kalıcı bulut veritabanı',
    offerEyebrow: 'NE SUNUYORUZ',
    offerTitle: 'Zamanınızı İş Takip Etmeye Değil, Katma Değerli Çıktılara Ayırın.',
    modulesEyebrow: 'MODÜLLER',
    modulesTitle: 'Tüm süreçlerinizi modüler bir yapıda tek platformda yönetin.',
    uiLanguage: 'Arayüz Dili',
    uiLanguageDesc: 'Uygulama ve ana sayfa dili',
    themeAppearance: 'Tema Görünümü',
    profileSecurity: 'Profil & Güvenlik',
    profileSecurityDesc: 'Ad soyad ve şifre güncelleme',
    edit: 'Düzenle',
  },
  en: {
    navOffer: 'What We Offer',
    navModules: 'Modules',
    navFaq: 'FAQ',
    navContact: 'Contact',
    liveDemo: 'Live Demo',
    openPanel: 'Open Panel',
    backToPanel: 'Back to Panel',
    signIn: 'Sign In',
    requestDemo: 'Request Demo',
    lightTheme: 'Light Theme',
    darkTheme: 'Dark Theme',
    heroBadge: 'ENTERPRISE ASSET & INVENTORY PLATFORM',
    heroTitle: 'Manage all company assets from one screen.',
    heroSubtitle: 'Fixed assets, custody receipts, QR physical audits, consumables, and depreciation tracking in one unified platform.',
    openLiveSystem: 'Open Live System',
    exploreModules: 'Explore Modules',
    featOtp: '2FA email OTP sign-in',
    featQr: 'PDF custody & 24-up QR print',
    featCloud: 'Persistent cloud database',
    offerEyebrow: 'WHAT WE OFFER',
    offerTitle: 'Focus on high-value outcomes instead of manual tracking.',
    modulesEyebrow: 'MODULES',
    modulesTitle: 'Manage all processes in one modular platform.',
    uiLanguage: 'Interface Language',
    uiLanguageDesc: 'Application and landing page language',
    themeAppearance: 'Theme Appearance',
    profileSecurity: 'Profile & Security',
    profileSecurityDesc: 'Update full name and password',
    edit: 'Edit',
  },
  de: {
    navOffer: 'Leistungen',
    navModules: 'Module',
    navFaq: 'FAQ',
    navContact: 'Kontakt',
    liveDemo: 'Live-Demo',
    openPanel: 'Zum Panel',
    backToPanel: 'Zurück zum Panel',
    signIn: 'Anmelden',
    requestDemo: 'Demo anfragen',
    lightTheme: 'Helles Design',
    darkTheme: 'Dunkles Design',
    heroBadge: 'ENTERPRISE ASSET- & INVENTARPLATTFORM',
    heroTitle: 'Alle Unternehmenswerte auf einem Bildschirm verwalten.',
    heroSubtitle: 'Anlagevermögen, Übergabeprotokolle, QR-Inventur, Verbrauchsmaterial und Abschreibungen auf einer Plattform.',
    openLiveSystem: 'Live-System öffnen',
    exploreModules: 'Module entdecken',
    featOtp: '2FA E-Mail-OTP-Anmeldung',
    featQr: 'PDF-Protokoll & 24er QR-Druck',
    featCloud: 'Persistente Cloud-Datenbank',
    offerEyebrow: 'WAS WIR BIETEN',
    offerTitle: 'Konzentrieren Sie sich auf Ergebnisse statt manueller Nachverfolgung.',
    modulesEyebrow: 'MODULE',
    modulesTitle: 'Alle Prozesse modular auf einer Plattform steuern.',
    uiLanguage: 'Sprache',
    uiLanguageDesc: 'Sprache der Anwendung und Startseite',
    themeAppearance: 'Design-Modus',
    profileSecurity: 'Profil & Sicherheit',
    profileSecurityDesc: 'Name und Passwort aktualisieren',
    edit: 'Bearbeiten',
  },
  fr: {
    navOffer: 'Notre Offre',
    navModules: 'Modules',
    navFaq: 'FAQ',
    navContact: 'Contact',
    liveDemo: 'Démo Live',
    openPanel: 'Ouvrir le Panel',
    backToPanel: 'Retour au Panel',
    signIn: 'Connexion',
    requestDemo: 'Demander une Démo',
    lightTheme: 'Thème Clair',
    darkTheme: 'Thème Sombre',
    heroBadge: 'PLATEFORME ENTREPRISE D’ACTIFS ET D’INVENTAIRE',
    heroTitle: 'Gérez tous les actifs de l’entreprise depuis un seul écran.',
    heroSubtitle: 'Immobilisations, reçus de garde, audits QR, consommables et suivi des amortissements réunis.',
    openLiveSystem: 'Ouvrir le Système',
    exploreModules: 'Explorer les Modules',
    featOtp: 'Connexion 2FA par e-mail OTP',
    featQr: 'PDF & impression 24 QR',
    featCloud: 'Base de données cloud persistante',
    offerEyebrow: 'CE QUE NOUS OFFRONS',
    offerTitle: 'Concentrez-vous sur la valeur ajoutée plutôt que sur le suivi manuel.',
    modulesEyebrow: 'MODULES',
    modulesTitle: 'Gérez tous vos processus sur une plateforme modulaire.',
    uiLanguage: 'Langue de l’interface',
    uiLanguageDesc: 'Langue de l’application et de l’accueil',
    themeAppearance: 'Apparence du Thème',
    profileSecurity: 'Profil & Sécurité',
    profileSecurityDesc: 'Modifier le nom et le mot de passe',
    edit: 'Modifier',
  },
  es: {
    navOffer: 'Qué Ofrecemos',
    navModules: 'Módulos',
    navFaq: 'Preguntas',
    navContact: 'Contacto',
    liveDemo: 'Demo en Vivo',
    openPanel: 'Ir al Panel',
    backToPanel: 'Volver al Panel',
    signIn: 'Iniciar Sesión',
    requestDemo: 'Solicitar Demo',
    lightTheme: 'Tema Claro',
    darkTheme: 'Tema Oscuro',
    heroBadge: 'PLATAFORMA EMPRESARIAL DE ACTIVOS E INVENTARIO',
    heroTitle: 'Gestiona todos los activos de tu empresa en una sola pantalla.',
    heroSubtitle: 'Activos fijos, actas de custodia, auditorías QR, consumibles y depreciación en una plataforma.',
    openLiveSystem: 'Abrir Sistema',
    exploreModules: 'Explorar Módulos',
    featOtp: 'Inicio 2FA con código por correo',
    featQr: 'PDF de custodia e impresión 24 QR',
    featCloud: 'Base de datos en la nube persistente',
    offerEyebrow: 'QUÉ OFRECEMOS',
    offerTitle: 'Enfócate en resultados de alto valor en lugar del seguimiento manual.',
    modulesEyebrow: 'MÓDULOS',
    modulesTitle: 'Gestiona todos los procesos en una plataforma modular.',
    uiLanguage: 'Idioma de la Interfaz',
    uiLanguageDesc: 'Idioma de la aplicación e inicio',
    themeAppearance: 'Apariencia del Tema',
    profileSecurity: 'Perfil y Seguridad',
    profileSecurityDesc: 'Actualizar nombre y contraseña',
    edit: 'Editar',
  },
  it: {
    navOffer: 'Cosa Offriamo',
    navModules: 'Moduli',
    navFaq: 'FAQ',
    navContact: 'Contatti',
    liveDemo: 'Demo Live',
    openPanel: 'Apri Pannello',
    backToPanel: 'Torna al Pannello',
    signIn: 'Accedi',
    requestDemo: 'Richiedi Demo',
    lightTheme: 'Tema Chiaro',
    darkTheme: 'Tema Scuro',
    heroBadge: 'PIATTAFORMA AZIENDALE ASSET E INVENTARIO',
    heroTitle: 'Gestisci tutti i beni aziendali da un’unica schermata.',
    heroSubtitle: 'Cespiti, verbali di affidamento, inventari QR, materiali di consumo e ammortamenti in un’unica piattaforma.',
    openLiveSystem: 'Apri Sistema Live',
    exploreModules: 'Esplora i Moduli',
    featOtp: 'Accesso 2FA via e-mail OTP',
    featQr: 'PDF affidamento & stampa 24 QR',
    featCloud: 'Database cloud persistente',
    offerEyebrow: 'COSA OFFRIAMO',
    offerTitle: 'Concentrati sui risultati ad alto valore invece che sul tracciamento manuale.',
    modulesEyebrow: 'MODULI',
    modulesTitle: 'Gestisci tutti i processi in una piattaforma modulare.',
    uiLanguage: 'Lingua Interfaccia',
    uiLanguageDesc: 'Lingua dell’app e della home',
    themeAppearance: 'Aspetto Tema',
    profileSecurity: 'Profilo & Sicurezza',
    profileSecurityDesc: 'Aggiorna nome e password',
    edit: 'Modifica',
  },
  pt: {
    navOffer: 'O Que Oferecemos',
    navModules: 'Módulos',
    navFaq: 'FAQ',
    navContact: 'Contato',
    liveDemo: 'Demo ao Vivo',
    openPanel: 'Abrir Painel',
    backToPanel: 'Voltar ao Painel',
    signIn: 'Entrar',
    requestDemo: 'Solicitar Demo',
    lightTheme: 'Tema Claro',
    darkTheme: 'Tema Escuro',
    heroBadge: 'PLATAFORMA CORPORATIVA DE ATIVOS E INVENTÁRIO',
    heroTitle: 'Gerencie todos os ativos da empresa em uma única tela.',
    heroSubtitle: 'Ativos fixos, termos de responsabilidade, inventário QR, consumíveis e depreciação em um só lugar.',
    openLiveSystem: 'Abrir Sistema',
    exploreModules: 'Explorar Módulos',
    featOtp: 'Login 2FA com código por e-mail',
    featQr: 'PDF de custódia & impressão 24 QR',
    featCloud: 'Banco de dados em nuvem persistente',
    offerEyebrow: 'O QUE OFERECEMOS',
    offerTitle: 'Foque em resultados de alto valor em vez de controle manual.',
    modulesEyebrow: 'MÓDULOS',
    modulesTitle: 'Gerencie todos os processos em uma plataforma modular.',
    uiLanguage: 'Idioma da Interface',
    uiLanguageDesc: 'Idioma do aplicativo e página inicial',
    themeAppearance: 'Aparência do Tema',
    profileSecurity: 'Perfil & Segurança',
    profileSecurityDesc: 'Atualizar nome e senha',
    edit: 'Editar',
  },
  nl: {
    navOffer: 'Wat Wij Bieden',
    navModules: 'Modules',
    navFaq: 'FAQ',
    navContact: 'Contact',
    liveDemo: 'Live Demo',
    openPanel: 'Open Paneel',
    backToPanel: 'Terug naar Paneel',
    signIn: 'Inloggen',
    requestDemo: 'Demo Aanvragen',
    lightTheme: 'Licht Thema',
    darkTheme: 'Donker Thema',
    heroBadge: 'ENTERPRISE ASSET- & INVENTARISPLATFORM',
    heroTitle: 'Beheer alle bedrijfsmiddelen vanuit één scherm.',
    heroSubtitle: 'Vaste activa, overdrachtsbewijzen, QR-audits, verbruiksartikelen en afschrijvingen op één platform.',
    openLiveSystem: 'Open Live Systeem',
    exploreModules: 'Bekijk Modules',
    featOtp: '2FA e-mail OTP-login',
    featQr: 'PDF-bewijs & 24-vaks QR-print',
    featCloud: 'Persistente clouddatabase',
    offerEyebrow: 'WAT WIJ BIEDEN',
    offerTitle: 'Focus op waardevolle resultaten in plaats van handmatig bijhouden.',
    modulesEyebrow: 'MODULES',
    modulesTitle: 'Beheer alle processen in één modulair platform.',
    uiLanguage: 'Interfacetaal',
    uiLanguageDesc: 'Taal van applicatie en startpagina',
    themeAppearance: 'Thema-uiterlijk',
    profileSecurity: 'Profiel & Beveiliging',
    profileSecurityDesc: 'Naam en wachtwoord bijwerken',
    edit: 'Bewerken',
  },
  ru: {
    navOffer: 'Возможности',
    navModules: 'Модули',
    navFaq: 'Вопросы',
    navContact: 'Контакты',
    liveDemo: 'Демо',
    openPanel: 'В панель',
    backToPanel: 'Вернуться в панель',
    signIn: 'Войти',
    requestDemo: 'Запросить демо',
    lightTheme: 'Светлая тема',
    darkTheme: 'Тёмная тема',
    heroBadge: 'КОРПОРАТИВНАЯ ПЛАТФОРМА УЧЁТА АКТИВОВ И ИНВЕНТАРЯ',
    heroTitle: 'Управляйте всеми активами компании с одного экрана.',
    heroSubtitle: 'Основные средства, акты приёма-передачи, QR-инвентаризация, расходники и амортизация на единой платформе.',
    openLiveSystem: 'Открыть систему',
    exploreModules: 'Изучить модули',
    featOtp: '2FA вход по коду на e-mail',
    featQr: 'PDF-акты и печать 24 QR-кодов',
    featCloud: 'Постоянная облачная база данных',
    offerEyebrow: 'ЧТО МЫ ПРЕДЛАГАЕМ',
    offerTitle: 'Сосредоточьтесь на результате, а не на ручном учёте.',
    modulesEyebrow: 'МОДУЛИ',
    modulesTitle: 'Управляйте всеми процессами на модульной платформе.',
    uiLanguage: 'Язык интерфейса',
    uiLanguageDesc: 'Язык панели и главной страницы',
    themeAppearance: 'Оформление темы',
    profileSecurity: 'Профиль и безопасность',
    profileSecurityDesc: 'Изменить имя и пароль',
    edit: 'Изменить',
  },
  ar: {
    navOffer: 'ماذا نقدم',
    navModules: 'الوحدات',
    navFaq: 'الأسئلة',
    navContact: 'اتصل بنا',
    liveDemo: 'عرض حي',
    openPanel: 'فتح اللوحة',
    backToPanel: 'العودة للوحة',
    signIn: 'تسجيل الدخول',
    requestDemo: 'طلب عرض',
    lightTheme: 'الوضع الفاتح',
    darkTheme: 'الوضع الداكن',
    heroBadge: 'منصة المؤسسات لإدارة الأصول والمخزون',
    heroTitle: 'أدر جميع أصول شركتك من شاشة واحدة.',
    heroSubtitle: 'الأصول الثابتة، محاضر العهدة، الجرد عبر QR، المستهلكات، والإهلاك في منصة موحدة.',
    openLiveSystem: 'فتح النظام',
    exploreModules: 'استكشاف الوحدات',
    featOtp: 'دخول ثنائي عبر رمز البريد',
    featQr: 'نماذج PDF وطباعة 24 رمز QR',
    featCloud: 'قاعدة بيانات سحابية دائمة',
    offerEyebrow: 'ماذا نقدم',
    offerTitle: 'ركّز على النتائج عالية القيمة بدلاً من التتبع اليدوي.',
    modulesEyebrow: 'الوحدات',
    modulesTitle: 'أدر جميع العمليات في منصة معيارية واحدة.',
    uiLanguage: 'لغة الواجهة',
    uiLanguageDesc: 'لغة التطبيق والصفحة الرئيسية',
    themeAppearance: 'مظهر السمة',
    profileSecurity: 'الملف الشخصي والأمان',
    profileSecurityDesc: 'تحديث الاسم وكلمة المرور',
    edit: 'تعديل',
  },
  ja: {
    navOffer: '提供機能',
    navModules: 'モジュール',
    navFaq: 'FAQ',
    navContact: 'お問い合わせ',
    liveDemo: 'ライブデモ',
    openPanel: 'パネルへ',
    backToPanel: 'パネルに戻る',
    signIn: 'ログイン',
    requestDemo: 'デモを依頼',
    lightTheme: 'ライトテーマ',
    darkTheme: 'ダークテーマ',
    heroBadge: '企業向け資産・在庫管理プラットフォーム',
    heroTitle: '企業の全資産をひとつの画面で管理。',
    heroSubtitle: '固定資産、貸与証、QR棚卸し、消耗品在庫、減価償却を一元管理。',
    openLiveSystem: 'システムを開く',
    exploreModules: 'モジュールを見る',
    featOtp: '2FA メールOTP認証',
    featQr: 'PDF貸与証・24面QR印刷',
    featCloud: '永続クラウドデータベース',
    offerEyebrow: '提供価値',
    offerTitle: '手作業の追跡ではなく、付加価値の高い成果に集中。',
    modulesEyebrow: 'モジュール',
    modulesTitle: 'すべての業務プロセスを統合プラットフォームで管理。',
    uiLanguage: '表示言語',
    uiLanguageDesc: 'アプリとトップページの言語',
    themeAppearance: 'テーマ設定',
    profileSecurity: 'プロフィールとセキュリティ',
    profileSecurityDesc: '氏名とパスワードの更新',
    edit: '編集',
  },
  zh: {
    navOffer: '核心优势',
    navModules: '功能模块',
    navFaq: '常见问题',
    navContact: '联系我们',
    liveDemo: '在线演示',
    openPanel: '进入面板',
    backToPanel: '返回面板',
    signIn: '用户登录',
    requestDemo: '预约演示',
    lightTheme: '浅色主题',
    darkTheme: '深色主题',
    heroBadge: '企业级固定资产与库存管理平台',
    heroTitle: '在一个屏幕上统一管理公司全部资产。',
    heroSubtitle: '固定资产、领用单据、QR扫码盘点、耗材库存与折旧核算一体化平台。',
    openLiveSystem: '进入系统',
    exploreModules: '浏览模块',
    featOtp: '2FA 邮箱验证码登录',
    featQr: 'PDF领用单与24联QR打印',
    featCloud: '云端持久化数据库',
    offerEyebrow: '核心优势',
    offerTitle: '把时间花在高价值产出上，而非繁琐的人工台账。',
    modulesEyebrow: '功能模块',
    modulesTitle: '通过模块化平台统一管理全流程业务。',
    uiLanguage: '界面语言',
    uiLanguageDesc: '应用与首页显示语言',
    themeAppearance: '主题外观',
    profileSecurity: '个人资料与安全',
    profileSecurityDesc: '修改姓名与登录密码',
    edit: '编辑',
  },
  az: {
    navOffer: 'Nə Təklif Edirik',
    navModules: 'Modullar',
    navFaq: 'Suallar',
    navContact: 'Əlaqə',
    liveDemo: 'Canlı Demo',
    openPanel: 'Panelə Keç',
    backToPanel: 'Panelə Qayıt',
    signIn: 'Giriş',
    requestDemo: 'Demo Tələb Et',
    lightTheme: 'Açıq Tema',
    darkTheme: 'Tünd Tema',
    heroBadge: 'KORPORATİV ƏMLAK VƏ İNVENTAR PLATFORMASI',
    heroTitle: 'Şirkət aktivlərinizi tək ekrandan idarə edin.',
    heroSubtitle: 'Əsas vəsaitlər, təhvil-təslim aktları, QR fiziki sayım, sərfiyyat stoku və amortizasiya tək platformada.',
    openLiveSystem: 'Sistemi Aç',
    exploreModules: 'Modullara Bax',
    featOtp: '2FA e-poçt OTP ilə giriş',
    featQr: 'PDF akt & 24-lü QR çapı',
    featCloud: 'Daimi bulud verilənlər bazası',
    offerEyebrow: 'NƏ TƏKLİF EDİRİK',
    offerTitle: 'Vaxtınızı əl ilə izləməyə deyil, dəyərli nəticələrə ayırın.',
    modulesEyebrow: 'MODULLAR',
    modulesTitle: 'Bütün prosesləri modul quruluşlu tək platformada idarə edin.',
    uiLanguage: 'İnterfeys Dili',
    uiLanguageDesc: 'Tətbiq və ana səhifə dili',
    themeAppearance: 'Tema Görünüşü',
    profileSecurity: 'Profil & Təhlükəsizlik',
    profileSecurityDesc: 'Ad soyad və şifrə yeniləmə',
    edit: 'Düzəliş et',
  },
};

type LangCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TranslationKeys;
  currentLangOption: LangOption;
};

const LanguageContext = createContext<LangCtx>({
  lang: 'tr',
  setLang: () => {},
  t: TRANSLATIONS.tr,
  currentLangOption: SUPPORTED_LANGS[0],
});

const VALID_CODES = new Set<string>(SUPPORTED_LANGS.map((l) => l.code));

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('vp_lang');
      if (saved && VALID_CODES.has(saved)) return saved as Lang;
      return 'tr';
    } catch {
      return 'tr';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      localStorage.setItem('vp_lang', next);
    } catch {
      // ignore storage errors
    }
  }

  const currentLangOption = SUPPORTED_LANGS.find((l) => l.code === lang) || SUPPORTED_LANGS[0];
  const t = TRANSLATIONS[lang] || TRANSLATIONS.tr;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, currentLangOption }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}

export type AuthCopy = {
  backHome: string;
  loginTab: string;
  registerTab: string;
  loginTitle: string;
  loginSubtitle: string;
  emailOrPhone: string;
  password: string;
  forgotLink: string;
  loginBtn: string;
  regTitle: string;
  regFounderTitle: string;
  regSubtitle: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  createBtn: string;
  navGroups: { overview: string; inventory: string; operations: string; organization: string; system: string };
};

const AUTH_COPY: Record<Lang, AuthCopy> = {
  tr: {
    backHome: 'Ana Sayfaya Dön',
    loginTab: 'Giriş Yap',
    registerTab: 'Ücretsiz Kayıt Ol',
    loginTitle: 'Hesabınıza giriş yapın',
    loginSubtitle: 'Şifre doğrulaması ardından e-postanıza tek kullanımlık kod gönderilir.',
    emailOrPhone: 'E-posta veya Telefon Numarası *',
    password: 'Şifre',
    forgotLink: 'Şifremi unuttum?',
    loginBtn: 'Giriş Yap',
    regTitle: 'Yeni Hesap Oluştur',
    regFounderTitle: 'Kurucu Yönetici Hesabı Oluştur',
    regSubtitle: 'E-posta kodu doğrulamasıyla hesabınızı oluşturun.',
    fullName: 'Ad Soyad *',
    companyName: 'Şirket / Kurum Adı *',
    email: 'E-posta *',
    phone: 'Telefon Numarası *',
    createBtn: 'Hesap Oluştur',
    navGroups: { overview: 'GENEL', inventory: 'ENVANTER', operations: 'OPERASYON', organization: 'EKİP', system: 'YÖNETİM' },
  },
  en: {
    backHome: 'Back to Home',
    loginTab: 'Sign In',
    registerTab: 'Free Sign Up',
    loginTitle: 'Sign in to your account',
    loginSubtitle: 'A one-time verification code will be sent to your email after password check.',
    emailOrPhone: 'Email or Phone Number *',
    password: 'Password',
    forgotLink: 'Forgot password?',
    loginBtn: 'Sign In',
    regTitle: 'Create New Account',
    regFounderTitle: 'Create Founder Admin Account',
    regSubtitle: 'Verify your email address to activate your workspace.',
    fullName: 'Full Name *',
    companyName: 'Company / Organization *',
    email: 'Email *',
    phone: 'Phone Number *',
    createBtn: 'Create Account',
    navGroups: { overview: 'OVERVIEW', inventory: 'INVENTORY', operations: 'OPERATIONS', organization: 'TEAM', system: 'ADMIN' },
  },
  de: {
    backHome: 'Zur Startseite',
    loginTab: 'Anmelden',
    registerTab: 'Kostenlos registrieren',
    loginTitle: 'Bei Ihrem Konto anmelden',
    loginSubtitle: 'Nach der Passwortprüfung wird ein Einmalcode an Ihre E-Mail gesendet.',
    emailOrPhone: 'E-Mail oder Telefonnummer *',
    password: 'Passwort',
    forgotLink: 'Passwort vergessen?',
    loginBtn: 'Anmelden',
    regTitle: 'Neues Konto erstellen',
    regFounderTitle: 'Gründer-Admin-Konto erstellen',
    regSubtitle: 'Bestätigen Sie Ihre E-Mail-Adresse per Code.',
    fullName: 'Vollständiger Name *',
    companyName: 'Firmenname *',
    email: 'E-Mail *',
    phone: 'Telefonnummer *',
    createBtn: 'Konto erstellen',
    navGroups: { overview: 'ÜBERSICHT', inventory: 'INVENTAR', operations: 'BETRIEB', organization: 'TEAM', system: 'VERWALTUNG' },
  },
  fr: {
    backHome: 'Retour à l’accueil',
    loginTab: 'Connexion',
    registerTab: 'Inscription gratuite',
    loginTitle: 'Connectez-vous à votre compte',
    loginSubtitle: 'Un code à usage unique sera envoyé à votre e-mail.',
    emailOrPhone: 'E-mail ou numéro de téléphone *',
    password: 'Mot de passe',
    forgotLink: 'Mot de passe oublié ?',
    loginBtn: 'Connexion',
    regTitle: 'Créer un compte',
    regFounderTitle: 'Créer le compte Admin fondateur',
    regSubtitle: 'Vérifiez votre e-mail pour activer votre espace.',
    fullName: 'Nom complet *',
    companyName: 'Nom de l’entreprise *',
    email: 'E-mail *',
    phone: 'Téléphone *',
    createBtn: 'Créer un compte',
    navGroups: { overview: 'GÉNÉRAL', inventory: 'INVENTAIRE', operations: 'OPÉRATIONS', organization: 'ÉQUIPE', system: 'ADMIN' },
  },
  es: {
    backHome: 'Volver al inicio',
    loginTab: 'Iniciar sesión',
    registerTab: 'Registro gratuito',
    loginTitle: 'Inicia sesión en tu cuenta',
    loginSubtitle: 'Se enviará un código único a tu correo tras verificar la contraseña.',
    emailOrPhone: 'Correo o número de teléfono *',
    password: 'Contraseña',
    forgotLink: '¿Olvidaste tu contraseña?',
    loginBtn: 'Iniciar sesión',
    regTitle: 'Crear nueva cuenta',
    regFounderTitle: 'Crear cuenta Admin fundadora',
    regSubtitle: 'Verifica tu correo para activar tu espacio.',
    fullName: 'Nombre completo *',
    companyName: 'Empresa *',
    email: 'Correo *',
    phone: 'Teléfono *',
    createBtn: 'Crear cuenta',
    navGroups: { overview: 'GENERAL', inventory: 'INVENTARIO', operations: 'OPERACIONES', organization: 'EQUIPO', system: 'GESTIÓN' },
  },
  it: {
    backHome: 'Torna alla Home',
    loginTab: 'Accedi',
    registerTab: 'Registrazione gratuita',
    loginTitle: 'Accedi al tuo account',
    loginSubtitle: 'Verrà inviato un codice monouso alla tua email.',
    emailOrPhone: 'Email o numero di telefono *',
    password: 'Password',
    forgotLink: 'Password dimenticata?',
    loginBtn: 'Accedi',
    regTitle: 'Crea nuovo account',
    regFounderTitle: 'Crea account Admin fondatore',
    regSubtitle: 'Verifica la tua email per attivare lo spazio.',
    fullName: 'Nome e Cognome *',
    companyName: 'Azienda *',
    email: 'Email *',
    phone: 'Telefono *',
    createBtn: 'Crea account',
    navGroups: { overview: 'GENERALE', inventory: 'INVENTARIO', operations: 'OPERAZIONI', organization: 'TEAM', system: 'GESTIONE' },
  },
  pt: {
    backHome: 'Voltar ao início',
    loginTab: 'Entrar',
    registerTab: 'Cadastro gratuito',
    loginTitle: 'Acesse sua conta',
    loginSubtitle: 'Um código único será enviado ao seu e-mail.',
    emailOrPhone: 'E-mail ou telefone *',
    password: 'Senha',
    forgotLink: 'Esqueci a senha?',
    loginBtn: 'Entrar',
    regTitle: 'Criar nova conta',
    regFounderTitle: 'Criar conta Admin fundadora',
    regSubtitle: 'Verifique seu e-mail para ativar sua conta.',
    fullName: 'Nome completo *',
    companyName: 'Empresa *',
    email: 'E-mail *',
    phone: 'Telefone *',
    createBtn: 'Criar conta',
    navGroups: { overview: 'GERAL', inventory: 'INVENTÁRIO', operations: 'OPERAÇÕES', organization: 'EQUIPE', system: 'GESTÃO' },
  },
  nl: {
    backHome: 'Terug naar home',
    loginTab: 'Inloggen',
    registerTab: 'Gratis registreren',
    loginTitle: 'Log in op uw account',
    loginSubtitle: 'Er wordt een eenmalige code naar uw e-mail gestuurd.',
    emailOrPhone: 'E-mail of telefoonnummer *',
    password: 'Wachtwoord',
    forgotLink: 'Wachtwoord vergeten?',
    loginBtn: 'Inloggen',
    regTitle: 'Nieuw account aanmaken',
    regFounderTitle: 'Beheerdersaccount aanmaken',
    regSubtitle: 'Verifieer uw e-mailadres om te starten.',
    fullName: 'Volledige naam *',
    companyName: 'Bedrijfsnaam *',
    email: 'E-mail *',
    phone: 'Telefoonnummer *',
    createBtn: 'Account aanmaken',
    navGroups: { overview: 'ALGEMEEN', inventory: 'INVENTARIS', operations: 'OPERATIES', organization: 'TEAM', system: 'BEHEER' },
  },
  ru: {
    backHome: 'На главную',
    loginTab: 'Войти',
    registerTab: 'Регистрация',
    loginTitle: 'Войдите в аккаунт',
    loginSubtitle: 'Одноразовый код будет отправлен на ваш e-mail.',
    emailOrPhone: 'E-mail или номер телефона *',
    password: 'Пароль',
    forgotLink: 'Забыли пароль?',
    loginBtn: 'Войти',
    regTitle: 'Создать аккаунт',
    regFounderTitle: 'Создать аккаунт администратора',
    regSubtitle: 'Подтвердите e-mail одноразовым кодом.',
    fullName: 'ФИО *',
    companyName: 'Компания *',
    email: 'E-mail *',
    phone: 'Телефон *',
    createBtn: 'Создать аккаунт',
    navGroups: { overview: 'ОБЗОР', inventory: 'ИНВЕНТАРЬ', operations: 'ОПЕРАЦИИ', organization: 'КОМАНДА', system: 'УПРАВЛЕНИЕ' },
  },
  ar: {
    backHome: 'العودة للرئيسية',
    loginTab: 'تسجيل الدخول',
    registerTab: 'تسجيل مجاني',
    loginTitle: 'سجّل الدخول إلى حسابك',
    loginSubtitle: 'سيتم إرسال رمز تحقق لمرة واحدة إلى بريدك الإلكتروني.',
    emailOrPhone: 'البريد الإلكتروني أو رقم الهاتف *',
    password: 'كلمة المرور',
    forgotLink: 'نسيت كلمة المرور؟',
    loginBtn: 'تسجيل الدخول',
    regTitle: 'إنشاء حساب جديد',
    regFounderTitle: 'إنشاء حساب المدير المؤسس',
    regSubtitle: 'تحقق من بريدك الإلكتروني لتفعيل حسابك.',
    fullName: 'الاسم الكامل *',
    companyName: 'اسم الشركة *',
    email: 'البريد الإلكتروني *',
    phone: 'رقم الهاتف *',
    createBtn: 'إنشاء حساب',
    navGroups: { overview: 'عام', inventory: 'المخزون', operations: 'العمليات', organization: 'الفريق', system: 'الإدارة' },
  },
  ja: {
    backHome: 'ホームへ戻る',
    loginTab: 'ログイン',
    registerTab: '無料登録',
    loginTitle: 'アカウントにログイン',
    loginSubtitle: 'パスワード確認後、メールにワンタイムコードが送信されます。',
    emailOrPhone: 'メールまたは電話番号 *',
    password: 'パスワード',
    forgotLink: 'パスワードを忘れた場合',
    loginBtn: 'ログイン',
    regTitle: '新規アカウント作成',
    regFounderTitle: '管理者アカウントを作成',
    regSubtitle: 'メール認証コードでアカウントを有効化します。',
    fullName: '氏名 *',
    companyName: '会社名 *',
    email: 'メールアドレス *',
    phone: '電話番号 *',
    createBtn: 'アカウント作成',
    navGroups: { overview: '概要', inventory: '資産・在庫', operations: '運用', organization: 'チーム', system: '管理' },
  },
  zh: {
    backHome: '返回首页',
    loginTab: '用户登录',
    registerTab: '免费注册',
    loginTitle: '登录您的账户',
    loginSubtitle: '验证密码后，系统将向您的邮箱发送一次性验证码。',
    emailOrPhone: '邮箱或手机号码 *',
    password: '密码',
    forgotLink: '忘记密码？',
    loginBtn: '登录',
    regTitle: '创建新账户',
    regFounderTitle: '创建创始人管理员账户',
    regSubtitle: '通过邮箱验证码激活您的账户。',
    fullName: '姓名 *',
    companyName: '公司名称 *',
    email: '邮箱 *',
    phone: '手机号码 *',
    createBtn: '创建账户',
    navGroups: { overview: '总览', inventory: '资产库存', operations: '运营', organization: '团队', system: '管理' },
  },
  az: {
    backHome: 'Ana Səhifəyə Qayıt',
    loginTab: 'Giriş',
    registerTab: 'Pulsuz Qeydiyyat',
    loginTitle: 'Hesabınıza daxil olun',
    loginSubtitle: 'Şifrə yoxlanışından sonra e-poçtunuza birdəfəlik kod göndərilir.',
    emailOrPhone: 'E-poçt və ya Telefon Nömrəsi *',
    password: 'Şifrə',
    forgotLink: 'Şifrəni unutdum?',
    loginBtn: 'Daxil ol',
    regTitle: 'Yeni Hesab Yarat',
    regFounderTitle: 'Qurucu İdarəçi Hesabı Yarat',
    regSubtitle: 'E-poçt kodu ilə hesabınızı təsdiqləyin.',
    fullName: 'Ad Soyad *',
    companyName: 'Şirkət Adı *',
    email: 'E-poçt *',
    phone: 'Telefon Nömrəsi *',
    createBtn: 'Hesab Yarat',
    navGroups: { overview: 'ÜMUMİ', inventory: 'İNVENTAR', operations: 'ƏMƏLİYYAT', organization: 'KOMANDA', system: 'İDARƏETMƏ' },
  },
};

export function getAuthCopy(lang: Lang): AuthCopy {
  return AUTH_COPY[lang] || AUTH_COPY.en;
}
