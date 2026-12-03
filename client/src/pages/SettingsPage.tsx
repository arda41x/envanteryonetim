import { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import type { CompanySettings } from '../types';
import { api } from '../api';
import { useToast } from '../components/Toast';

export function SettingsPage({
  settings,
  onSaved
}: {
  settings: CompanySettings | null;
  onSaved: (s: CompanySettings) => void;
}) {
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);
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

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
          Kurum & Belge Ayarları
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Buradaki şirket bilgileri resmi Zimmet Tutanakları ve QR Demirbaş Etiketlerinde otomatik
          olarak kullanılır.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <Building2 className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Kurumsal Kimlik</h3>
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
              Otomatik Demirbaş Kod Ön Eki
            </label>
            <input
              value={form.asset_prefix}
              onChange={(e) => setForm({ ...form, asset_prefix: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Yetkili Adı (Tutanak İmza)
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
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}
