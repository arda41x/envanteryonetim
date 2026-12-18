export type AccentId = 'emerald' | 'blue' | 'violet' | 'rose' | 'amber' | 'cyan';

export interface AccentTheme {
  id: AccentId;
  name: string;
  primary: string;
  hover: string;
  light: string;
  soft: string;
  softLightBg: string;
}

export const ACCENT_THEMES: AccentTheme[] = [
  {
    id: 'emerald',
    name: 'Zümrüt Yeşil',
    primary: '#059669',
    hover: '#047857',
    light: '#34D399',
    soft: 'rgba(5, 150, 105, 0.16)',
    softLightBg: '#ECFDF5',
  },
  {
    id: 'blue',
    name: 'Okyanus Mavisi',
    primary: '#2563EB',
    hover: '#1D4ED8',
    light: '#60A5FA',
    soft: 'rgba(37, 99, 235, 0.16)',
    softLightBg: '#EFF6FF',
  },
  {
    id: 'violet',
    name: 'Kraliyet Moru',
    primary: '#7C3AED',
    hover: '#6D28D9',
    light: '#A78BFA',
    soft: 'rgba(124, 58, 237, 0.16)',
    softLightBg: '#F5F3FF',
  },
  {
    id: 'rose',
    name: 'Yakut Kırmızı',
    primary: '#E11D48',
    hover: '#BE123C',
    light: '#FB7185',
    soft: 'rgba(225, 29, 72, 0.16)',
    softLightBg: '#FFF1F2',
  },
  {
    id: 'amber',
    name: 'Kehribar Turuncu',
    primary: '#D97706',
    hover: '#B45309',
    light: '#FBBF24',
    soft: 'rgba(217, 119, 6, 0.16)',
    softLightBg: '#FFFBEB',
  },
  {
    id: 'cyan',
    name: 'Turkuaz',
    primary: '#0891B2',
    hover: '#0E7490',
    light: '#22D3EE',
    soft: 'rgba(8, 145, 178, 0.16)',
    softLightBg: '#ECFEFF',
  },
];

const STORAGE_KEY = 'vp_accent';

export function getSavedAccent(): AccentId {
  try {
    const val = localStorage.getItem(STORAGE_KEY) as AccentId | null;
    if (val && ACCENT_THEMES.some((t) => t.id === val)) return val;
  } catch {
    // ignore
  }
  return 'emerald';
}

export function applyAccentTheme(id: AccentId) {
  const theme = ACCENT_THEMES.find((t) => t.id === id) || ACCENT_THEMES[0];
  const root = document.documentElement;
  root.style.setProperty('--vp-accent', theme.primary);
  root.style.setProperty('--vp-accent-hover', theme.hover);
  root.style.setProperty('--vp-accent-light', theme.light);
  root.style.setProperty('--vp-accent-soft', theme.soft);
  root.style.setProperty('--vp-accent-soft-bg', theme.softLightBg);
  root.setAttribute('data-accent', theme.id);
  try {
    localStorage.setItem(STORAGE_KEY, theme.id);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('vp-accent-change', { detail: theme.id }));
}
