import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  MailCheck,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { api, setAuthToken } from '../api';
import type { AuthUser, OtpChallengeResponse } from '../types';
import { LegalModal, type LegalDocType } from '../components/LegalModal';
import { useToast } from '../components/Toast';

function formatCountdown(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AuthPage({
  initialMode,
  demoEnabled = true,
  hasUsers = true,
  onModeChange,
  onBack,
  onSuccess
}: {
  initialMode: 'login' | 'register' | 'forgot';
  demoEnabled?: boolean;
  hasUsers?: boolean;
  onModeChange?: (mode: 'login' | 'register' | 'forgot') => void;
  onBack: () => void;
  onSuccess: (user: AuthUser) => void;
}) {
  const { notify } = useToast();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [regForm, setRegForm] = useState({
    company_name: '',
    full_name: '',
    email: '',
    password: ''
  });

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  function switchMode(next: 'login' | 'register' | 'forgot') {
    setMode(next);
    setChallenge(null);
    setOtpError('');
    onModeChange?.(next);
  }

  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [expiresLeft, setExpiresLeft] = useState(300);
  const [resendCooldown, setResendCooldown] = useState(30);
  const [resending, setResending] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!challenge) return;
    const timer = setInterval(() => {
      setExpiresLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  function startChallenge(res: OtpChallengeResponse) {
    setChallenge(res);
    setDigits(['', '', '', '', '', '']);
    setOtpError('');
    setExpiresLeft(res.expiresInSeconds || 300);
    setResendCooldown(30);
    setTimeout(() => inputRefs.current[0]?.focus(), 60);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.login(loginForm);
      startChallenge(res);
      notify('info', 'Doğrulama kodu gönderildi', `${res.email} adresine 6 haneli kod iletildi.`);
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
      startChallenge(res);
      notify('info', 'Doğrulama kodu gönderildi', `${res.email} adresini onaylayarak hesabınızı açın.`);
    } catch (err) {
      notify('error', 'Kayıt başarısız', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.forgotPassword(forgotEmail);
      setResetNewPassword('');
      startChallenge(res);
      notify('info', 'Sıfırlama kodu gönderildi', `${res.email} adresine 6 haneli kod iletildi.`);
    } catch (err) {
      notify('error', 'Gönderilemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e?: React.FormEvent, explicitCode?: string) {
    e?.preventDefault();
    if (!challenge) return;
    const code = explicitCode ?? digits.join('');
    if (code.length !== 6) {
      setOtpError('Lütfen 6 haneli doğrulama kodunu eksiksiz girin.');
      return;
    }
    setLoading(true);
    setOtpError('');
    try {
      if (challenge.purpose === 'reset') {
        if (resetNewPassword.length < 6) {
          setOtpError('Yeni şifreniz en az 6 karakter olmalıdır.');
          setLoading(false);
          return;
        }
        await api.resetPassword({
          challengeId: challenge.challengeId,
          code,
          new_password: resetNewPassword
        });
        notify('success', 'Şifreniz yenilendi', 'Yeni şifrenizle giriş yapabilirsiniz.');
        setLoginForm({ email: challenge.email, password: '' });
        switchMode('login');
        return;
      }

      const res = await api.verifyOtp({ challengeId: challenge.challengeId, code });
      setAuthToken(res.token);
      notify(
        'success',
        challenge.purpose === 'register'
          ? 'Hesabınız doğrulandı ve açıldı'
          : `Hoş geldiniz, ${res.user.full_name}`,
        res.user.company_name
      );
      onSuccess(res.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kod doğrulanamadı.';
      setOtpError(msg);
      notify('error', 'Doğrulama başarısız', msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!challenge || resendCooldown > 0) return;
    setResending(true);
    setOtpError('');
    try {
      const res = await api.resendOtp(challenge.challengeId);
      setChallenge((prev) => (prev ? { ...prev, mailMode: res.mailMode } : null));
      setDigits(['', '', '', '', '', '']);
      setExpiresLeft(res.expiresInSeconds || 300);
      setResendCooldown(30);
      notify('success', 'Yeni kod gönderildi', `${challenge.email} adresini kontrol edin.`);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err) {
      notify('error', 'Kod gönderilemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setResending(false);
    }
  }

  function handleDigitChange(idx: number, raw: string) {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, i) => {
        next[i] = c;
      });
      setDigits(next);
      inputRefs.current[Math.min(5, chars.length - 1)]?.focus();
      if (chars.length === 6 && challenge?.purpose !== 'reset') {
        handleVerifyOtp(undefined, next.join(''));
      }
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < 5) inputRefs.current[idx + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6 && challenge?.purpose !== 'reset') {
      handleVerifyOtp(undefined, joined);
    }
  }

  function handleDigitKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  }

  async function quickDemo(role: 'admin' | 'staff') {
    setLoading(true);
    try {
      const res = await api.demoLogin(role);
      setAuthToken(res.token);
      notify(
        'success',
        `Canlı Demo: ${res.user.full_name}`,
        role === 'admin' ? 'Yönetici (Admin) hesabı açıldı' : 'Personel hesabı açıldı'
      );
      onSuccess(res.user);
    } catch (err) {
      notify('error', 'Demo girişi başarısız', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F3F4F6] grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Matte Obsidian Auth Form */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 bg-[#0E1017] border-r border-white/[0.07]">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ana Sayfaya Dön
          </button>

          <button onClick={onBack} className="flex items-center gap-2 cursor-pointer">
            <span className="w-7 h-7 rounded-lg bg-white text-[#0B0D12] flex items-center justify-center font-bold text-sm">
              V
            </span>
            <span className="font-semibold text-sm text-white">VarlıkPro</span>
          </button>
        </div>

        <div className="max-w-md w-full mx-auto py-10 space-y-6">
          {challenge ? (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] text-blue-400 flex items-center justify-center">
                  {challenge.purpose === 'reset' ? (
                    <KeyRound className="w-5 h-5" />
                  ) : (
                    <MailCheck className="w-5 h-5" />
                  )}
                </div>
                <h2 className="text-2xl font-semibold text-white">
                  {challenge.purpose === 'reset' ? 'Şifre Sıfırlama Kodu' : 'E-posta Doğrulama'}
                </h2>
                <p className="text-sm text-zinc-400">
                  <strong className="text-white">{challenge.email}</strong> adresine gönderilen 6
                  haneli doğrulama kodunu girin.
                </p>
              </div>

              <div className="grid grid-cols-6 gap-2.5">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={d}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(i, e)}
                    className="h-12 text-center font-mono text-lg font-semibold rounded-lg bg-[#151822] border border-white/[0.12] text-white focus:outline-none focus:border-blue-500"
                  />
                ))}
              </div>

              {challenge.purpose === 'reset' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Yeni Şifre *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {otpError && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
                  {otpError}
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  Kalan süre: {formatCountdown(expiresLeft)}
                </span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-medium text-blue-400 hover:underline disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
                  {resendCooldown > 0 ? `Tekrar gönder (${resendCooldown}s)` : 'Kodu tekrar gönder'}
                </button>
              </div>

              <button
                disabled={loading || expiresLeft <= 0}
                type="submit"
                className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {loading
                  ? 'Doğrulanıyor...'
                  : challenge.purpose === 'reset'
                    ? 'Şifremi Güncelle'
                    : 'Doğrula ve Devam Et'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setChallenge(null);
                  setOtpError('');
                }}
                className="w-full text-center text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                ← Farklı e-posta ile dene
              </button>
            </form>
          ) : (
            <>
              {mode !== 'forgot' && (
                <div className="grid grid-cols-2 p-1 rounded-lg bg-[#151822] border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`h-9 rounded-md text-xs font-semibold transition cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Giriş Yap
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`h-9 rounded-md text-xs font-semibold transition cursor-pointer ${
                      mode === 'register'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Ücretsiz Kayıt Ol
                  </button>
                </div>
              )}

              {mode === 'forgot' ? (
                <form onSubmit={handleForgot} className="space-y-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-white">Şifremi Unuttum</h2>
                    <p className="text-sm text-zinc-400 mt-1">
                      Kayıtlı e-posta adresinizi girin, 6 haneli şifre sıfırlama kodu gönderelim.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Kayıtlı E-posta
                    </label>
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="ad.soyad@sirketiniz.com"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Gönderiliyor...' : 'Sıfırlama Kodu Gönder'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full text-center text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    ← Giriş ekranına dön
                  </button>
                </form>
              ) : mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-white">Hesabınıza giriş yapın</h2>
                    <p className="text-sm text-zinc-400 mt-1">
                      Şifre doğrulaması ardından e-postanıza tek kullanımlık kod gönderilir.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">E-posta</label>
                    <input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      placeholder="ad.soyad@sirketiniz.com"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-zinc-300">Şifre</label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(loginForm.email);
                          switchMode('forgot');
                        }}
                        className="text-xs font-medium text-blue-400 hover:underline cursor-pointer"
                      >
                        Şifremi unuttum?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <h2 className="text-2xl font-semibold text-white">
                      {!hasUsers ? 'Kurucu Yönetici Hesabı Oluştur' : 'Yeni Hesap Oluştur'}
                    </h2>
                    <p className="text-sm text-zinc-400 mt-1">
                      {!hasUsers
                        ? 'Sistemdeki ilk hesap olduğunuz için doğrulama sonrası otomatik Yönetici (Admin) yetkisi alırsınız.'
                        : 'E-posta kodu doğrulamasıyla hesabınızı oluşturun.'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Ad Soyad *
                    </label>
                    <input
                      required
                      value={regForm.full_name}
                      onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                      placeholder="Örn: Ahmet Yılmaz"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Şirket / Kurum Adı *
                    </label>
                    <input
                      required
                      value={regForm.company_name}
                      onChange={(e) => setRegForm({ ...regForm, company_name: e.target.value })}
                      placeholder="Örn: Anadolu Lojistik A.Ş."
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      E-posta *
                    </label>
                    <input
                      type="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="ad.soyad@sirketiniz.com"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Şifre *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="En az 6 karakter"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-[#151822] border border-white/[0.12] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Hesap oluşturuluyor...' : 'Hesap Oluştur'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-center text-zinc-500 leading-relaxed">
                    Devam ederek{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('terms')}
                      className="text-zinc-300 underline font-medium cursor-pointer"
                    >
                      Kullanım Koşulları
                    </button>{' '}
                    ve{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('kvkk')}
                      className="text-zinc-300 underline font-medium cursor-pointer"
                    >
                      KVKK Aydınlatma Metni
                    </button>
                    ’ni kabul etmiş olursunuz.
                  </p>
                </form>
              )}

              {demoEnabled && (
                <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Kurulum yapmadan incelemek ister misiniz?</span>
                  <button
                    disabled={loading}
                    onClick={() => quickDemo('admin')}
                    className="font-semibold text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Canlı Demo
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="text-[11px] text-zinc-500 flex items-center justify-between">
          <span>© {new Date().getFullYear()} VarlıkPro</span>
          <span>6698 Sayılı KVKK Uyumlu</span>
        </div>
      </div>

      {/* Right: Deep Slate Security Assurance Column */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#0B0D12] text-white p-12 flex-col justify-between">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          Kurumsal Güvenlik & Denetim Standardı
        </div>

        <div className="space-y-6">
          <h3 className="text-3xl font-normal leading-tight text-white">
            Envanterinizin tamamı her zaman güncel, izlenebilir ve denetime hazır.
          </h3>

          <div className="space-y-3.5">
            {[
              {
                title: 'İki Aşamalı E-Posta Doğrulama (OTP)',
                desc: 'Her oturum açma ve yeni hesap kaydı 6 haneli tek kullanımlık e-posta kodu ile doğrulanır.'
              },
              {
                title: 'Tam Zaman Damgalı Denetim İzi',
                desc: 'Demirbaş ekleme, zimmet onayı, işten çıkış iadesi ve kargo sevkiyatları anlık kaydedilir.'
              },
              {
                title: 'Rol Bazlı Yetki Kontrolü',
                desc: 'Yönetici ve Personel yetkileri ayrıdır; ekip kullanıcıları yönetim panelinden kontrol edilir.'
              }
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-xl bg-[#131620] border border-white/[0.08] flex items-start gap-3"
              >
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-white">{item.title}</div>
                  <div className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-zinc-500">VarlıkPro Kurumsal Envanter Platformu</div>
      </div>

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
