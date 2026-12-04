import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  KeyRound,
  MailCheck,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { api, setAuthToken } from '../api';
import type { AuthUser, OtpChallengeResponse } from '../types';
import { useToast } from '../components/Toast';

function formatCountdown(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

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
    password: ''
  });

  // OTP Verification State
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
      const res = await api.verifyOtp({ challengeId: challenge.challengeId, code });
      setAuthToken(res.token);
      notify(
        'success',
        challenge.purpose === 'register' ? 'Hesabınız doğrulandı ve açıldı' : `Hoş geldiniz, ${res.user.full_name}`,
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
      notify('error', 'Gönderilemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setResending(false);
    }
  }

  function handleDigitChange(index: number, raw: string) {
    const onlyDigits = raw.replace(/\D/g, '');
    setOtpError('');

    if (onlyDigits.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6 && i < onlyDigits.length; i++) {
        next[i] = onlyDigits[i];
      }
      setDigits(next);
      const focusIdx = Math.min(5, onlyDigits.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = onlyDigits;
    setDigits(next);
    if (onlyDigits && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    setOtpError('');
    inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  }

  async function quickDemo(role: 'admin' | 'staff') {
    setLoading(true);
    try {
      const res = await api.demoLogin(role);
      setAuthToken(res.token);
      notify(
        'success',
        'Demo oturumu açıldı',
        `${res.user.full_name} (${res.user.role === 'admin' ? 'Yönetici' : 'Personel'})`
      );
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
            <img src="/favicon.svg?v=2" alt="VarlıkPro" className="w-7 h-7 rounded-lg shadow-sm" />
            <span className="font-display font-bold text-sm text-white">VarlıkPro</span>
          </div>
        </div>

        <div className="relative max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> 2 Aşamalı E-posta Doğrulama (OTP)
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight leading-tight text-white">
            Her giriş ve hesap açılışı 6 haneli tek kullanımlık kodla korunur.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            E-posta adresinize gönderilen 5 dakika geçerli doğrulama kodu onaylanmadan ne yeni
            hesap oluşturulur ne de panele erişim verilir.
          </p>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 flex items-center gap-4">
            <img
              src="/products/laptop.jpg"
              alt="MacBook Pro"
              className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-bold text-blue-400">GÜVENLİ OTURUM</div>
              <div className="text-xs font-bold text-white truncate">PBKDF2 + 6 Haneli E-posta OTP</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                5 deneme koruması · 5 dk geçerlilik · 30 sn yeniden gönderim
              </div>
            </div>
          </div>
        </div>

        <div className="relative text-xs text-zinc-500">
          VarlıkPro · Kurumsal Demirbaş ve Envanter Yönetimi
        </div>
      </div>

      {/* Right Auth / OTP Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6">
          <button
            onClick={onBack}
            className="lg:hidden inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Ana Sayfa
          </button>

          {challenge ? (
            /* STEP 2: 6-DIGIT OTP VERIFICATION */
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                  <MailCheck className="w-5 h-5" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  E-posta Doğrulama Kodu
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  <strong className="text-white">{challenge.email}</strong> adresine gönderilen 6
                  haneli doğrulama kodunu girin.{' '}
                  {challenge.purpose === 'register'
                    ? 'Kod doğrulanmadan hesap oluşturulmaz.'
                    : 'Kod doğrulanmadan giriş yapılamaz.'}
                </p>
              </div>

              <form onSubmit={(e) => handleVerifyOtp(e)} className="space-y-5">
                {/* 6 Segmented OTP Boxes */}
                <div className="grid grid-cols-6 gap-2.5" onPaste={handlePaste}>
                  {digits.map((d, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={d}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      aria-label={`Kod hanesi ${idx + 1}`}
                      className={`h-14 text-center font-mono text-2xl font-extrabold rounded-xl bg-white/[0.04] border transition focus:outline-none ${
                        otpError
                          ? 'border-rose-500 text-rose-300 focus:border-rose-400'
                          : d
                            ? 'border-blue-500/70 text-white focus:border-blue-400'
                            : 'border-white/12 text-white focus:border-blue-500 focus:bg-white/[0.06]'
                      }`}
                    />
                  ))}
                </div>

                {otpError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
                    {otpError}
                  </div>
                )}

                {/* Countdown & Resend Row */}
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono tabular-nums ${
                      expiresLeft <= 30 ? 'text-rose-400' : 'text-zinc-400'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {expiresLeft > 0 ? `Geçerlilik: ${formatCountdown(expiresLeft)}` : 'Süre doldu'}
                  </span>

                  <button
                    type="button"
                    disabled={resendCooldown > 0 || resending}
                    onClick={handleResend}
                    className="inline-flex items-center gap-1.5 font-semibold text-blue-400 hover:text-blue-300 disabled:text-zinc-600 cursor-pointer disabled:cursor-not-allowed transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                    {resendCooldown > 0 ? `Tekrar gönder (${resendCooldown}s)` : 'Yeni Kod Gönder'}
                  </button>
                </div>

                <button
                  disabled={loading || expiresLeft === 0 || digits.join('').length !== 6}
                  type="submit"
                  className="w-full py-3 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {loading
                    ? 'Doğrulanıyor...'
                    : challenge.purpose === 'register'
                      ? 'Kodu Doğrula ve Hesabı Oluştur'
                      : 'Kodu Doğrula ve Giriş Yap'}
                </button>
              </form>

              <p className="text-[11px] text-center text-zinc-500">
                E-posta gelen kutunuzda göremiyorsanız <strong>Spam / Gereksiz</strong> klasörünü kontrol edin.
              </p>

              <button
                type="button"
                onClick={() => {
                  setChallenge(null);
                  setOtpError('');
                }}
                className="w-full py-2 text-xs text-zinc-400 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                E-posta adresini değiştir / Geri dön
              </button>
            </div>
          ) : (
            /* STEP 1: LOGIN OR REGISTER FORM */
            <>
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
                    <h2 className="font-display text-2xl font-bold text-white">
                      Hesabınıza Giriş Yapın
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Şifreniz doğrulandıktan sonra e-postanıza 6 haneli giriş kodu gönderilir.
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
                    <h2 className="font-display text-2xl font-bold text-white">
                      Personel Hesabı Oluştur
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Yeni hesaplar otomatik Personel yetkisiyle ve e-posta kodu doğrulamasıyla
                      açılır.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Ad Soyad *</label>
                    <input
                      required
                      value={regForm.full_name}
                      onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                      placeholder="Örn: Ahmet Yılmaz"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">
                      Şirket / Departman *
                    </label>
                    <input
                      required
                      value={regForm.company_name}
                      onChange={(e) => setRegForm({ ...regForm, company_name: e.target.value })}
                      placeholder="Örn: Teknoloji A.Ş."
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-blue-500"
                    />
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
                    {loading ? 'Hesap oluşturuluyor...' : 'Hesap Oluştur'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}

              {/* Understated Corporate Demo Access */}
              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-zinc-500">Kurulum yapmadan incelemek ister misiniz?</span>
                <button
                  disabled={loading}
                  onClick={() => quickDemo('admin')}
                  className="font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 transition cursor-pointer"
                >
                  Canlı Demo
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
