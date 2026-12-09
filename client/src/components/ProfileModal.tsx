import { useEffect, useState } from 'react';
import { KeyRound, Save, User } from 'lucide-react';
import { api } from '../api';
import type { AuthUser } from '../types';
import { Modal } from './Modal';
import { useToast } from './Toast';

export function ProfileModal({
  open,
  user,
  onClose,
  onUserUpdated
}: {
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onUserUpdated: (u: AuthUser) => void;
}) {
  const { notify } = useToast();
  const [tab, setTab] = useState<'info' | 'password'>('info');
  const [saving, setSaving] = useState(false);

  const [infoForm, setInfoForm] = useState({
    full_name: '',
    title: '',
    company_name: ''
  });
  const [passForm, setPassForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  useEffect(() => {
    if (open && user) {
      setTab('info');
      setInfoForm({
        full_name: user.full_name,
        title: user.title || '',
        company_name: user.company_name || ''
      });
      setPassForm({ current_password: '', new_password: '', confirm_password: '' });
    }
  }, [open, user]);

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile(infoForm);
      onUserUpdated(res.user);
      notify('success', 'Profil güncellendi', 'Hesap bilgileriniz kaydedildi.');
      onClose();
    } catch (err) {
      notify('error', 'Güncellenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (passForm.new_password !== passForm.confirm_password) {
      notify('error', 'Şifreler uyuşmuyor', 'Yeni şifre ve tekrar alanı aynı olmalıdır.');
      return;
    }
    setSaving(true);
    try {
      await api.changePassword({
        current_password: passForm.current_password,
        new_password: passForm.new_password
      });
      notify('success', 'Şifreniz değiştirildi', 'Yeni şifreniz hemen geçerlidir.');
      setPassForm({ current_password: '', new_password: '', confirm_password: '' });
      onClose();
    } catch (err) {
      notify('error', 'Şifre değiştirilemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Hesap Profilim"
      subtitle={user ? `${user.email} · ${user.role === 'admin' ? 'Yönetici (Admin)' : 'Personel'}` : ''}
      size="sm"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08]">
          <button
            onClick={() => setTab('info')}
            className={`py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'info'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                : 'text-zinc-500'
            }`}
          >
            <User className="w-3.5 h-3.5" /> Bilgilerim
          </button>
          <button
            onClick={() => setTab('password')}
            className={`py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'password'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                : 'text-zinc-500'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> Şifre Değiştir
          </button>
        </div>

        {tab === 'info' ? (
          <form onSubmit={handleSaveInfo} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Ad Soyad
              </label>
              <input
                required
                value={infoForm.full_name}
                onChange={(e) => setInfoForm({ ...infoForm, full_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Unvan / Görev
              </label>
              <input
                value={infoForm.title}
                onChange={(e) => setInfoForm({ ...infoForm, title: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şirket / Departman
              </label>
              <input
                value={infoForm.company_name}
                onChange={(e) => setInfoForm({ ...infoForm, company_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
              >
                Kapat
              </button>
              <button
                disabled={saving}
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Mevcut Şifre
              </label>
              <input
                type="password"
                required
                value={passForm.current_password}
                onChange={(e) => setPassForm({ ...passForm, current_password: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yeni Şifre (en az 6 karakter)
              </label>
              <input
                type="password"
                minLength={6}
                required
                value={passForm.new_password}
                onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yeni Şifre Tekrar
              </label>
              <input
                type="password"
                minLength={6}
                required
                value={passForm.confirm_password}
                onChange={(e) => setPassForm({ ...passForm, confirm_password: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                disabled={saving}
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
              >
                {saving ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
