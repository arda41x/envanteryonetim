import { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { api, setAuthToken } from '../api';
import type { AuthUser } from '../types';
import { useToast } from '../components/Toast';

export function AuthPage({
  initialMode,
  onBack,
  onSuccess
}: {
  initialMode: 'login' | 'register';
  onBack: () => void;
  onSuccess: (user: AuthUser) => void;
}) {
  const { notify } = useToast();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    company_name: '',
    full_name: '',
    email: '',
    password: '',
    role: 'admin' as 'admin' | 'staff'
  });

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.login(loginForm);
      setAuthToken(res.token);
      notify('success', `Hoş geldiniz, ${res.user.full_name}`, `${res.user.company_name}`);
      onSuccess(res.user);
    } catch (err) {
      notify('error', 'Giriş başarısız', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.register(regForm);
      setAuthToken(res.token);
      notify('success', 'Hesabınız oluşturuldu', `${res.user.company_name} çalışma alanı hazır.`);
      onSuccess(res.user);
    } catch (err) {
      notify('error', 'Kayıt başarısız', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }

  async function quickDemo(email: string, password: string) {
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      setAuthToken(res.token);
      notify('success', `Demo oturumu açıldı`, `${res.user.full_name} (${res.user.role === 'admin' ? 'Yönetici' : 'Personel'})`);
      onSuccess(res.user);
    } catch (err) {
      notify('error', 'Giriş hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex">
      {/* Left Showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden border-r border-white/[0.08] p-12 flex-col justify-between bg-[#08090D]">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/20 blur-[120px]" />

        <div className="relative flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ana Sayfaya Dön
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center font-extrabold text-xs text-white">
              VP
            </div>
            <span className="font-display font-bold text-sm text-white">VarlıkPro</span>
          </div>
        </div>

        <div className="relative max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> PBKDF2 Şifreli Oturum & Rol Yetkilendirme
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight leading-tight text-white">
            Kurumsal envanterinizi saniyeler içinde yönetmeye başlayın.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Kendi şirket hesabınızı oluşturabilir veya hazır kurumsal demo hesaplarıyla hem{' '}
            <strong className="text-white">Yönetici (Admin)</strong> hem{' '}
            <strong className="text-white">Personel</strong> yetkilerini anında test edebilirsiniz.
          </p>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 flex items-center gap-4">
            <img
              src="/products/laptop.jpg"
              alt="MacBook Pro"
              className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-bold text-blue-400">DMB-2026-001</div>
              <div className="text-xs font-bold text-white truncate">MacBook Pro 14" M3 Pro</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Gerçek zamanlı QR etiket, zimmet ve amortisman
              </div>
            </div>
          </div>
        </div>

        <div className="relative text-xs text-zinc-500">
          VarlıkPro OS · Kurumsal Demirbaş ve Envanter Yönetimi
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6">
          <button
            onClick={onBack}
            className="lg:hidden inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Ana Sayfa
          </button>

          {/* Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            <button
              onClick={() => setMode('login')}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Giriş Yap
            </button>
            <button
              onClick={() => setMode('register')}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Ücretsiz Kayıt Ol
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Hesabınıza Giriş Yapın</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Kurumsal e-posta ve şifrenizle çalışma alanınıza erişin.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">E-posta</label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="ad.soyad@sirket.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Şifre</label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                disabled={loading}
                type="submit"
                className="w-full py-3 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Yeni Hesap Oluştur</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Şirketinizi kaydedin ve anında kullanmaya başlayın.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Şirket Adı *</label>
                <input
                  required
                  value={regForm.company_name}
                  onChange={(e) => setRegForm({ ...regForm, company_name: e.target.value })}
                  placeholder="Örn: Kuzey Teknoloji A.Ş."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Ad Soyad *</label>
                  <input
                    required
                    value={regForm.full_name}
                    onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                    placeholder="Arda Kaya"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Hesap Rolü</label>
                  <select
                    value={regForm.role}
                    onChange={(e) =>
                      setRegForm({ ...regForm, role: e.target.value as 'admin' | 'staff' })
                    }
                    className="w-full px-3 py-2.5 text-sm rounded-xl bg-[#0B0C10] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="admin">Yönetici (Admin)</option>
                    <option value="staff">Personel</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Kurumsal E-posta *
                </label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  placeholder="ad.soyad@sirket.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Şifre (en az 6 karakter) *
                </label>
                <input
                  type="password"
                  minLength={6}
                  required
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                disabled={loading}
                type="submit"
                className="w-full py-3 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Oluşturuluyor...' : 'Hesabı Oluştur ve Başla'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {/* Quick Role Demo Accounts */}
          <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
            <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
              Tek Tıkla Canlı Demo Hesapları
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                disabled={loading}
                onClick={() => quickDemo('arda@kuzeytek.com.tr', 'Varlik2026!')}
                className="p-3 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-300">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Yönetici (Admin)
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">Arda Kaya · Tam Yetki</div>
              </button>
              <button
                disabled={loading}
                onClick={() => quickDemo('ahmet@kuzeytek.com.tr', 'Personel2026!')}
                className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                  <UserCheck className="w-3.5 h-3.5" />
                  Personel
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">Ahmet Yılmaz · Kısıtlı</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
