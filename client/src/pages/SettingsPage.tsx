import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  Check,
  CreditCard,
  Database,
  Download,
  Globe,
  HardDrive,
  ImagePlus,
  Layers,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserCog,
  X
} from 'lucide-react';
import type { AuthUser, CompanySettings, SystemStatus } from '../types';
import { SUPPORTED_LANGS, useLang, type Lang } from '../i18n';
import { PLAN_TIERS, getPlanTier, type PlanId } from '../plans';
import { ACCENT_THEMES } from '../accentTheme';
import { useAccentTheme } from '../components/AccentPicker';
import {
  api,
  DEFAULT_BRANCHES,
  DEFAULT_CATEGORIES,
  DEFAULT_DEPARTMENTS,
  DEFAULT_INV_CATEGORIES,
  getAuthToken,
  parseSettingsList
} from '../api';
import { ConfirmModal } from '../components/Modal';
import { useToast } from '../components/Toast';

function TagListEditor({
  label,
  hint,
  placeholder,
  items,
  onChange
}: {
  label: string;
  hint: string;
  placeholder: string;
  items: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  function addItem() {
    const clean = draft.trim();
    if (!clean) return;
    if (items.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...items, clean]);
    setDraft('');
  }

  return (
    <div className="space-y-2">
      <div>
        <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">{label}</div>
        <div className="text-[11px] text-zinc-500">{hint}</div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-zinc-100 dark:bg-white/[0.06] text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/10"
          >
            {item}
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(items.filter((x) => x !== item))}
                className="text-zinc-400 hover:text-rose-500 transition cursor-pointer"
                title="Kaldır"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
        />
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white/[0.08] text-white hover:bg-zinc-800 dark:hover:bg-white/[0.14] transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Ekle
        </button>
      </div>
    </div>
  );
}

export function SettingsPage({
  settings,
  isAdmin = true,
  darkMode = true,
  currentPlan = 'pro',
  onPlanUpdated,
  onToggleTheme,
  onOpenProfile,
  onLogout,
  onSaved,
  onRestored
}: {
  settings: CompanySettings | null;
  isAdmin?: boolean;
  darkMode?: boolean;
  currentPlan?: PlanId;
  onPlanUpdated?: (u: AuthUser) => void;
  onToggleTheme?: () => void;
  onOpenProfile?: () => void;
  onLogout?: () => void;
  onSaved: (s: CompanySettings) => void;
  onRestored: () => Promise<void>;
}) {
  const { notify } = useToast();
  const { lang, setLang, t, currentLangOption } = useLang();
  const { accent, selectAccent } = useAccentTheme();
  const [planBusy, setPlanBusy] = useState(false);
  const activeTier = getPlanTier(currentPlan);

  async function handleSelectPlan(nextPlan: PlanId) {
    if (nextPlan === activeTier.id || planBusy) return;
    setPlanBusy(true);
    try {
      const res = await api.updatePlan(nextPlan);
      onPlanUpdated?.(res.user);
      const nextTier = getPlanTier(nextPlan);
      notify('success', 'Paket güncellendi', `${nextTier.name} (₺${nextTier.monthlyPrice.toLocaleString('tr-TR')}/ay) aktif edildi.`);
    } catch (err) {
      notify('error', 'Paket güncellenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setPlanBusy(false);
    }
  }
  const [prefs, setPrefs] = useState<{
    warrantyAlerts: boolean;
    lowStockAlerts: boolean;
    emailNotifs: boolean;
    compactTables: boolean;
  }>(() => {
    try {
      const raw = localStorage.getItem('vp_prefs');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      warrantyAlerts: true,
      lowStockAlerts: true,
      emailNotifs: true,
      compactTables: false
    };
  });

  function togglePref(key: keyof typeof prefs, label: string) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('vp_prefs', JSON.stringify(next));
      } catch {
        // ignore
      }
      notify('success', 'Tercih güncellendi', `${label}: ${next[key] ? 'Açık' : 'Kapalı'}`);
      return next;
    });
  }

  function resetLocalPrefs() {
    const def = { warrantyAlerts: true, lowStockAlerts: true, emailNotifs: true, compactTables: false };
    setPrefs(def);
    try {
      localStorage.setItem('vp_prefs', JSON.stringify(def));
    } catch {
      // ignore
    }
    notify('info', 'Tercihler sıfırlandı', 'Varsayılan bildirim ve görünüm ayarları geri yüklendi.');
  }
  const [saving, setSaving] = useState(false);
  const [savingOrg, setSavingOrg] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [status, setStatus] = useState<SystemStatus | null>(null);

  const [form, setForm] = useState<CompanySettings>({
    company_name: '',
    tax_office: '',
    tax_no: '',
    address: '',
    asset_prefix: 'DMB-2026',
    admin_name: '',
    admin_role: '',
    company_logo_url: '',
    demo_enabled: 'true'
  });

  const [branches, setBranches] = useState<string[]>(DEFAULT_BRANCHES);
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [invCategories, setInvCategories] = useState<string[]>(DEFAULT_INV_CATEGORIES);

  useEffect(() => {
    if (settings) {
      setForm(settings);
      setBranches(parseSettingsList(settings.branches_json, DEFAULT_BRANCHES));
      setDepartments(parseSettingsList(settings.departments_json, DEFAULT_DEPARTMENTS));
      setCategories(parseSettingsList(settings.categories_json, DEFAULT_CATEGORIES));
      setInvCategories(parseSettingsList(settings.inv_categories_json, DEFAULT_INV_CATEGORIES));
    }
  }, [settings]);

  async function loadHealth() {
    const s = await api.getSystemStatus();
    setStatus(s);
  }

  useEffect(() => {
    loadHealth();
  }, []);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      notify('error', 'Dosya çok büyük', 'Logo görseli en fazla 3 MB olabilir.');
      return;
    }
    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Görsel okunamadı.'));
        reader.readAsDataURL(file);
      });
      const res = await api.uploadImage(dataUrl);
      const updated = await api.updateSettings({ company_logo_url: res.url });
      onSaved(updated);
      notify('success', 'Şirket logosu güncellendi', 'Zimmet tutanaklarında yeni logonuz görünecektir.');
    } catch (err) {
      notify('error', 'Logo yüklenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateSettings({
        company_name: form.company_name,
        tax_office: form.tax_office,
        tax_no: form.tax_no,
        address: form.address,
        asset_prefix: form.asset_prefix,
        admin_name: form.admin_name,
        admin_role: form.admin_role,
        company_logo_url: form.company_logo_url || ''
      });
      onSaved(updated);
      notify(
        'success',
        'Kurum ayarları kaydedildi',
        'Zimmet tutanakları ve QR etiketleri yeni bilgilerle güncellendi.'
      );
    } catch (err) {
      notify('error', 'Kayıt hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveOrgLists() {
    setSavingOrg(true);
    try {
      const updated = await api.updateSettings({
        branches_json: JSON.stringify(branches),
        departments_json: JSON.stringify(departments),
        categories_json: JSON.stringify(categories),
        inv_categories_json: JSON.stringify(invCategories)
      });
      onSaved(updated);
      notify(
        'success',
        'Organizasyon tanımları kaydedildi',
        'Tüm şube, departman ve kategori seçicileri anında güncellendi.'
      );
    } catch (err) {
      notify('error', 'Kayıt hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingOrg(false);
    }
  }

  async function handleToggleDemo() {
    const nextVal = form.demo_enabled === 'false' ? 'true' : 'false';
    try {
      const updated = await api.updateSettings({ demo_enabled: nextVal });
      onSaved(updated);
      notify(
        'success',
        nextVal === 'true' ? 'Demo girişi açıldı' : 'Demo girişi kapatıldı',
        nextVal === 'true'
          ? 'Ziyaretçiler tek tıkla demo butonunu görebilir.'
          : 'Site tamamen gerçek giriş/kayıt moduna alındı.'
      );
    } catch (err) {
      notify('error', 'Güncellenemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleClearDemo() {
    setClearingDemo(true);
    try {
      await api.clearDemoData();
      setClearConfirmOpen(false);
      notify(
        'success',
        'Gerçek kullanıma geçildi',
        'Tüm örnek demo verileri temizlendi. Kendi şube, personel ve demirbaşlarınızı ekleyebilirsiniz.'
      );
      await Promise.all([onRestored(), loadHealth()]);
    } catch (err) {
      notify('error', 'Temizleme hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setClearingDemo(false);
    }
  }

  async function handleDownloadBackup() {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/backup', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Yedek indirilemedi.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `varlikpro-yedek-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('success', 'JSON yedeği indirildi', 'Tüm demirbaş, zimmet, stok ve lisans verileri kaydedildi.');
    } catch (err) {
      notify('error', 'Yedekleme hatası', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.restoreBackup(parsed);
      notify('success', 'Yedekten geri yüklendi', `${res.restoredAssets} demirbaş ve tüm tablolar geri yüklendi.`);
      await Promise.all([onRestored(), loadHealth()]);
    } catch (err) {
      notify('error', 'Geri yükleme hatası', err instanceof Error ? err.message : 'Geçersiz JSON dosyası.');
    } finally {
      setRestoring(false);
      e.target.value = '';
    }
  }

  const demoIsOn = form.demo_enabled !== 'false';

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
          {isAdmin ? 'Ayarlar, Kurum & Sistem Yönetimi' : 'Hesap & Görünüm Ayarları'}
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {isAdmin
            ? 'Görünüm, dil, şirket bilgileri, şube/departman/kategori tanımları ve yedekleme'
            : 'Tema, dil tercihleri ve profil & şifre ayarlarınızı yönetin'}
        </p>
      </div>

      {/* Personal Preferences Card (Visible to All Users) */}
      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10">
          <div>
            <div className="text-xs font-bold text-zinc-950 dark:text-white">Görünüm Teması</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">
              {darkMode ? 'Koyu Antrasit Mod' : 'Beyaz (Açık) Mod'}
            </div>
          </div>
          {onToggleTheme && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 mr-1">
                {ACCENT_THEMES.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => selectAccent(th.id)}
                    title={th.name}
                    className={`w-5 h-5 rounded-full border-2 transition cursor-pointer ${
                      accent === th.id ? 'border-zinc-950 dark:border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: th.primary }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#0F1419] border border-zinc-200 dark:border-white/15 text-zinc-800 dark:text-zinc-100 hover:border-[#059669] cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Beyaz' : 'Koyu'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10">
          <div>
            <div className="text-xs font-bold text-zinc-950 dark:text-white">{t.uiLanguage}</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">
              {currentLangOption.flag} {currentLangOption.nativeName} ({currentLangOption.label})
            </div>
          </div>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            aria-label={t.uiLanguage}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#0F1419] border border-zinc-200 dark:border-white/15 text-zinc-800 dark:text-zinc-100 hover:border-[#059669] cursor-pointer outline-none"
          >
            {SUPPORTED_LANGS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.flag} {opt.nativeName} ({opt.label})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10">
          <div>
            <div className="text-xs font-bold text-zinc-950 dark:text-white">{t.profileSecurity}</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">{t.profileSecurityDesc}</div>
          </div>
          {onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5" />
              <span>{t.edit}</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications & Session Preferences (Visible to All Users) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 space-y-3.5">
          <div className="flex items-center gap-2 pb-2.5 border-b border-zinc-100 dark:border-white/[0.07]">
            <Bell className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
            <div>
              <div className="text-xs font-bold text-zinc-950 dark:text-white">
                Bildirim & Çalışma Tercihleri
              </div>
              <div className="text-[11px] text-zinc-500">
                Uyarı kapsamı ve arayüz davranışını kişiselleştirin
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {(
              [
                {
                  key: 'warrantyAlerts',
                  title: 'Garanti Bitiş Uyarıları',
                  desc: 'Süresi yaklaşan cihazlar için panel uyarısı göster'
                },
                {
                  key: 'lowStockAlerts',
                  title: 'Kritik Sarf Stok Uyarıları',
                  desc: 'Minimum seviyenin altına düşen stokları vurgula'
                },
                {
                  key: 'emailNotifs',
                  title: 'E-Posta Bildirimleri',
                  desc: 'Zimmet ve talep onaylarında e-posta bilgilendirmesi'
                },
                {
                  key: 'compactTables',
                  title: 'Kompakt Tablo Modu',
                  desc: 'Listelerde daha sıkı satır aralığı kullan'
                }
              ] as const
            ).map((item) => {
              const enabled = prefs[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/10"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePref(item.key, item.title)}
                    className={`w-10 h-5 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                      enabled ? 'bg-[#059669]' : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                    aria-label={item.title}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-2.5 border-b border-zinc-100 dark:border-white/[0.07]">
              <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
              <div>
                <div className="text-xs font-bold text-zinc-950 dark:text-white">
                  Oturum & Güvenlik Kontrolleri
                </div>
                <div className="text-[11px] text-zinc-500">
                  2FA e-posta doğrulamalı kurumsal oturum yönetimi
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/10 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Yetki Düzeyi</span>
                <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                  {isAdmin ? 'Kurum Yöneticisi (Admin)' : 'Standart Personel'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Giriş Güvenliği</span>
                <span className="font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                  2FA E-Posta OTP Aktif
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Aktif Tema / Dil</span>
                <span className="font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                  {darkMode ? 'Koyu' : 'Beyaz'} · {lang.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={resetLocalPrefs}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Tercihleri Sıfırla
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Çıkış Yap
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Subscription / Package Tiers */}
      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
            <div>
              <div className="text-xs font-bold text-zinc-950 dark:text-white">
                Paket & Abonelik Planı
              </div>
              <div className="text-[11px] text-zinc-500">
                Aktif paketiniz: <span className="font-semibold text-[#059669] dark:text-[#34D399]">{activeTier.name} (₺{activeTier.monthlyPrice.toLocaleString('tr-TR')}/ay)</span>
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-[#059669] dark:text-[#34D399] border border-emerald-500/20">
            {activeTier.maxAssets ? `Maks. ${activeTier.maxAssets} Demirbaş` : 'Sınırsız Demirbaş'} · {activeTier.maxUsers ? `Maks. ${activeTier.maxUsers} Kullanıcı` : 'Sınırsız Kullanıcı'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLAN_TIERS.map((tier) => {
            const isCurrent = tier.id === activeTier.id;
            return (
              <div
                key={tier.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition ${
                  isCurrent
                    ? 'border-[#059669] bg-emerald-50/40 dark:bg-[#059669]/10'
                    : 'border-zinc-200/90 dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.02]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-zinc-950 dark:text-white">{tier.name}</span>
                    {tier.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#059669]/15 text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1">
                        {tier.id === 'enterprise' && <Sparkles className="w-2.5 h-2.5" />}
                        {tier.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-500">{tier.subtitle}</div>
                  <div className="pt-1">
                    <span className="text-xl font-extrabold text-zinc-950 dark:text-white">
                      ₺{tier.monthlyPrice.toLocaleString('tr-TR')}
                    </span>
                    <span className="text-xs text-zinc-500"> / ay</span>
                  </div>
                  <div className="space-y-1 pt-2 border-t border-zinc-200/70 dark:border-white/[0.07]">
                    {tier.features.map((f) => (
                      <div key={f} className="text-[11px] text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                    {tier.missingFeatures.map((m) => (
                      <div key={m} className="text-[11px] text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5 line-through">
                        <X className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span>{m}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || planBusy}
                  onClick={() => handleSelectPlan(tier.id)}
                  className={`w-full py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    isCurrent
                      ? 'bg-[#059669] text-white cursor-default'
                      : 'bg-white dark:bg-[#0F1419] border border-zinc-200 dark:border-white/15 text-zinc-800 dark:text-zinc-100 hover:border-[#059669] hover:text-[#059669]'
                  }`}
                >
                  {isCurrent ? 'Aktif Paketiniz' : 'Bu Pakete Geç'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {isAdmin && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Company Identity + Organization Lists */}
        <div className="lg:col-span-7 space-y-5">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Kurumsal Kimlik & Logo</h3>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-zinc-200 dark:border-white/10 hover:bg-zinc-50 dark:hover:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 cursor-pointer transition">
                <ImagePlus className="w-3.5 h-3.5 text-blue-500" />
                {uploadingLogo ? 'Yükleniyor...' : form.company_logo_url ? 'Logoyu Değiştir' : 'Şirket Logosu Yükle'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>

            {form.company_logo_url && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <img
                    src={form.company_logo_url}
                    alt="Şirket logosu"
                    className="w-11 h-11 rounded-lg object-contain bg-white border border-zinc-200 p-1"
                  />
                  <div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-white">Kurumsal Belge Logosu Aktif</div>
                    <div className="text-[11px] text-zinc-500">Zimmet tutanaklarında üst başlıkta görünür</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const updated = await api.updateSettings({ company_logo_url: '' });
                    onSaved(updated);
                    notify('info', 'Logo kaldırıldı');
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Kaldır
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Şirket Ünvanı
                </label>
                <input
                  required
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Vergi Dairesi
                </label>
                <input
                  value={form.tax_office}
                  onChange={(e) => setForm({ ...form, tax_office: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Vergi Kimlik No (VKN)
                </label>
                <input
                  value={form.tax_no}
                  onChange={(e) => setForm({ ...form, tax_no: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Merkez Adresi
                </label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Demirbaş Kod Ön Eki
                </label>
                <input
                  value={form.asset_prefix}
                  onChange={(e) => setForm({ ...form, asset_prefix: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Yetkili Adı (Tutanak)
                </label>
                <input
                  value={form.admin_name}
                  onChange={(e) => setForm({ ...form, admin_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Yetkili Unvanı
                </label>
                <input
                  value={form.admin_role}
                  onChange={(e) => setForm({ ...form, admin_role: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                disabled={saving}
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Kaydediliyor...' : 'Kurum Bilgilerini Kaydet'}
              </button>
            </div>
          </form>

          {/* Dynamic Organization Lists */}
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
              <Layers className="w-4 h-4 text-violet-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                  Şube, Departman & Kategori Tanımları
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Kendi ofis/depo şubelerinizi, departmanlarınızı ve kategorilerinizi dışarıdan özelleştirin
                </p>
              </div>
            </div>

            <TagListEditor
              label="Şubeler / Lokasyonlar"
              hint="Üst menü şube filtresi, demirbaş, stok, personel ve sayım ekranlarında kullanılır"
              placeholder="Yeni şube ekle (ör. Bursa Fabrika)"
              items={branches}
              onChange={setBranches}
            />

            <TagListEditor
              label="Departmanlar"
              hint="Personel kartları ve talep formlarında kullanılır"
              placeholder="Yeni departman ekle (ör. Üretim & Lojistik)"
              items={departments}
              onChange={setDepartments}
            />

            <TagListEditor
              label="Demirbaş Kategorileri"
              hint="Demirbaş ekleme, filtreleme ve amortisman dağılımında kullanılır"
              placeholder="Yeni kategori ekle (ör. Tıbbi Cihaz)"
              items={categories}
              onChange={setCategories}
            />

            <TagListEditor
              label="Sarf & Stok Kategorileri"
              hint="Depo sarf malzeme kartlarında kullanılır"
              placeholder="Yeni stok kategorisi ekle (ör. Yedek Parça)"
              items={invCategories}
              onChange={setInvCategories}
            />

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={savingOrg}
                onClick={handleSaveOrgLists}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingOrg ? 'Kaydediliyor...' : 'Organizasyon Listelerini Kaydet'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Production Mode & Demo Control + Backup/Restore + System Health */}
        <div className="lg:col-span-5 space-y-5">
          {/* Site Mode & Clear Demo Card */}
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
              <ShieldCheck className="w-4 h-4 text-blue-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                  Site Modu & Demo Yönetimi
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Demo butonlarını kapatın veya tek tıkla sıfır gerçek kuruluma geçin
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.06]">
              <div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Tek Tıkla Demo Girişi
                </div>
                <div className="text-[11px] text-zinc-500">
                  {demoIsOn
                    ? 'Ana sayfada "Canlı Demo" butonları görünür'
                    : 'Kapalı — yalnızca gerçek e-posta & OTP ile giriş'}
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleDemo}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 ${
                  demoIsOn
                    ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500/25'
                    : 'bg-zinc-200 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-white/15'
                }`}
              >
                {demoIsOn ? 'Açık · Kapat' : 'Kapalı · Aç'}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/[0.06] border border-rose-500/20 space-y-2.5">
              <div className="flex items-start gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-rose-600 dark:text-rose-400">
                    Gerçek Kullanıma Geç (Demo Verilerini Temizle)
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Örnek demirbaş, personel, stok, zimmet ve demo hesaplarını siler; aktif yönetici
                    hesabınızı ve kurum ayarlarınızı koruyarak siteyi sıfırdan gerçek kullanıma açar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Demo Verilerini Temizle & Gerçek Moda Geç
              </button>
            </div>
          </div>

          {/* Backup & Restore Card */}
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
              <Database className="w-4 h-4 text-emerald-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                  Veritabanı Yedekleme & Geri Yükleme
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Tüm verilerinizi tek tıkla .json olarak yedekleyin veya geri yükleyin
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Tam Sistem Yedeği İndir (.json)
              </button>

              <label className="w-full py-2.5 px-4 rounded-xl bg-zinc-100 dark:bg-white/[0.05] hover:bg-zinc-200 dark:hover:bg-white/[0.09] border border-zinc-200 dark:border-white/10 text-zinc-800 dark:text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer">
                <Upload className="w-4 h-4 text-blue-500" />
                {restoring ? 'Geri Yükleniyor...' : 'JSON Yedeğinden Geri Yükle'}
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Live System Health Card */}
          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Sistem Sağlığı</h3>
              </div>
              <button
                onClick={loadHealth}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                title="Yenile"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {status && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Durum</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-500">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Çevrimiçi & Sağlıklı
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">E-posta OTP Servisi</span>
                  <span
                    className={`font-semibold ${
                      status.mailMode === 'unconfigured' ? 'text-rose-500' : 'text-emerald-500'
                    }`}
                  >
                    {status.mailMode === 'brevo'
                      ? 'Brevo API (Canlı)'
                      : status.mailMode === 'resend'
                        ? 'Resend API (Canlı)'
                        : status.mailMode === 'smtp'
                          ? 'Gmail / SMTP (Canlı)'
                          : 'Bağlı Değil (.env Gerekli)'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06]">
                    <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                      <HardDrive className="w-3 h-3" /> SQLite
                    </div>
                    <div className="font-bold text-zinc-900 dark:text-white mt-0.5">
                      {status.dbSizeKb} KB
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06]">
                    <div className="text-[10px] text-zinc-400">Bellek</div>
                    <div className="font-bold text-zinc-900 dark:text-white mt-0.5">
                      {status.memoryMb} MB
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06]">
                    <div className="text-[10px] text-zinc-400">Node</div>
                    <div className="font-mono font-bold text-zinc-900 dark:text-white mt-0.5 text-[11px]">
                      {status.nodeVersion}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-white/[0.06] grid grid-cols-2 gap-1.5 text-[11px] text-zinc-400 tabular-nums">
                  <span>Demirbaş: <strong className="text-zinc-900 dark:text-zinc-200">{status.counts.assets}</strong></span>
                  <span>Personel: <strong className="text-zinc-900 dark:text-zinc-200">{status.counts.employees}</strong></span>
                  <span>Lisans: <strong className="text-zinc-900 dark:text-zinc-200">{status.counts.licenses}</strong></span>
                  <span>Tedarikçi: <strong className="text-zinc-900 dark:text-zinc-200">{status.counts.suppliers}</strong></span>
                  <span>Talep: <strong className="text-zinc-900 dark:text-zinc-200">{status.counts.requests}</strong></span>
                  <span>Sayım: <strong className="text-zinc-900 dark:text-zinc-200">{status.counts.audits}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      <ConfirmModal
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearDemo}
        title="Demo Verilerini Temizle ve Gerçek Moda Geç?"
        message="Tüm örnek demirbaşlar, personeller, stok kartları, zimmetler, lisanslar ve demo kullanıcı hesapları silinecek; tek tıkla demo girişi kapatılacaktır. Aktif yönetici hesabınız ve kurum ayarlarınız korunur. (Dilerseniz öncesinde sağdaki butondan JSON yedeği alabilirsiniz.)"
        confirmLabel={clearingDemo ? 'Temizleniyor...' : 'Evet, Demo Verilerini Temizle'}
        danger
      />
    </div>
  );
}
