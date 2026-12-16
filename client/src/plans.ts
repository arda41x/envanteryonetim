export type PlanId = 'starter' | 'pro' | 'enterprise';

export interface PlanTier {
  id: PlanId;
  name: string;
  tierLabel: string;
  subtitle: string;
  badge?: string;
  monthlyPrice: number;
  yearlyMonthlyPrice: number;
  maxAssets: number | null;
  maxUsers: number | null;
  maxBranches: number | null;
  features: string[];
  missingFeatures: string[];
}

export const PLAN_TIERS: PlanTier[] = [
  {
    id: 'starter',
    name: 'Başlangıç',
    tierLabel: 'Temel Paket',
    subtitle: 'Küçük ofis ve başlangıç ekipleri için',
    monthlyPrice: 490,
    yearlyMonthlyPrice: 390,
    maxAssets: 25,
    maxUsers: 2,
    maxBranches: 1,
    features: [
      '25 Demirbaş & Zimmet Kaydı',
      '2 Kullanıcı & 1 Şube',
      'Temel QR Etiket Oluşturma',
      '2FA E-Posta Doğrulama',
    ],
    missingFeatures: [
      'Dijital İmza & Takvim',
      'AI Asistan & VUK Raporu',
    ],
  },
  {
    id: 'pro',
    name: 'Profesyonel',
    tierLabel: 'Orta Paket',
    subtitle: 'Büyüyen ekipler için tam operasyon',
    badge: 'En Popüler',
    monthlyPrice: 1490,
    yearlyMonthlyPrice: 1190,
    maxAssets: 250,
    maxUsers: 15,
    maxBranches: 5,
    features: [
      '250 Demirbaş & Sınırsız Zimmet',
      '15 Kullanıcı & 5 Şube',
      'Dijital İmza & PDF Tutanak',
      'Takvim, Sarf Stok & Bakım',
      '24’lü Toplu QR Etiket Baskı',
    ],
    missingFeatures: [
      'AI Asistan & Sınırsız Kayıt',
    ],
  },
  {
    id: 'enterprise',
    name: 'Kurumsal',
    tierLabel: 'Üst Paket',
    subtitle: 'Büyük ölçekli kurumlar için sınırsız güç',
    badge: 'Tam Donanımlı',
    monthlyPrice: 3990,
    yearlyMonthlyPrice: 3190,
    maxAssets: null,
    maxUsers: null,
    maxBranches: null,
    features: [
      'Sınırsız Demirbaş, Kullanıcı & Şube',
      'Akıllı Envanter Asistanı (AI)',
      'VUK Amortisman & Finansal Rapor',
      'Tam Denetim İzi & JSON Yedek',
      'Öncelikli Destek & Özel Şablon',
    ],
    missingFeatures: [],
  },
];

export function getPlanTier(planId?: string | null): PlanTier {
  return PLAN_TIERS.find((p) => p.id === planId) || PLAN_TIERS[1];
}
