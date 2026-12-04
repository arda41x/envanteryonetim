import { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Database,
  Download,
  HardDrive,
  RefreshCw,
  Save,
  Upload
} from 'lucide-react';
import type { CompanySettings, SystemStatus } from '../types';
import { api, getAuthToken } from '../api';
import { useToast } from '../components/Toast';

export function SettingsPage({
  settings,
  onSaved,
  onRestored
}: {
  settings: CompanySettings | null;
  onSaved: (s: CompanySettings) => void;
  onRestored: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [form, setForm] = useState<CompanySettings>({
    company_name: '',
    tax_office: '',
    tax_no: '',
    address: '',
    asset_prefix: 'DMB-2026',
    admin_name: '',
    admin_role: ''
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  async function loadHealth() {
    const s = await api.getSystemStatus();
    setStatus(s);
  }

  useEffect(() => {
    loadHealth();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateSettings(form);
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

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
          Kurum Ayarları, Yedekleme & Sistem Sağlığı
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Belge üst bilgileri, tek tıkla JSON yedekleme/geri yükleme ve canlı sunucu metrikleri
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Company Identity Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white dark:bg-[#0D0E12] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-white/[0.07]">
            <Building2 className="w-4 h-4 text-blue-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">Kurumsal Kimlik</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şirket Ünvanı
              </label>
              <input
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Vergi Dairesi
              </label>
              <input
                value={form.tax_office}
                onChange={(e) => setForm({ ...form, tax_office: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Vergi Kimlik No (VKN)
              </label>
              <input
                value={form.tax_no}
                onChange={(e) => setForm({ ...form, tax_no: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Merkez Adresi
              </label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Demirbaş Kod Ön Eki
              </label>
              <input
                value={form.asset_prefix}
                onChange={(e) => setForm({ ...form, asset_prefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yetkili Adı (Tutanak)
              </label>
              <input
                value={form.admin_name}
                onChange={(e) => setForm({ ...form, admin_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yetkili Unvanı
              </label>
              <input
                value={form.admin_role}
                onChange={(e) => setForm({ ...form, admin_role: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              disabled={saving}
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-500 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
            </button>
          </div>
        </form>

        {/* Right: Backup/Restore + System Health */}
        <div className="lg:col-span-5 space-y-5">
          {/* Backup & Restore Card */}
          <div className="bg-white dark:bg-[#0D0E12] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-4">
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
          <div className="bg-white dark:bg-[#0D0E12] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-6 space-y-4">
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
                    {status.mailMode === 'resend'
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
                  <span>Demirbaş: <strong className="text-zinc-200">{status.counts.assets}</strong></span>
                  <span>Personel: <strong className="text-zinc-200">{status.counts.employees}</strong></span>
                  <span>Lisans: <strong className="text-zinc-200">{status.counts.licenses}</strong></span>
                  <span>Tedarikçi: <strong className="text-zinc-200">{status.counts.suppliers}</strong></span>
                  <span>Talep: <strong className="text-zinc-200">{status.counts.requests}</strong></span>
                  <span>Sayım: <strong className="text-zinc-200">{status.counts.audits}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
