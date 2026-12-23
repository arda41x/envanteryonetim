import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import { api, setAuthToken } from '../api';
import { formatPhoneInput } from '../utils/formatInputs';
import type { AuthUser, OtpChallengeResponse } from '../types';
import { PLAN_TIERS, getPlanTier, type PlanId } from '../plans';
import { LegalModal, type LegalDocType } from '../components/LegalModal';
import { getAuthCopy, useLang } from '../i18n';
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
  const { lang } = useLang();
  const ac = getAuthCopy(lang);
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regRole, setRegRole] = useState<'admin' | 'staff'>('admin');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regForm, setRegForm] = useState({
    company_name: '',
    invite_code: '',
    full_name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('pro');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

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
      const res = await api.register({ ...regForm, role: regRole, plan: selectedPlan });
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
      if (res.pendingApproval) {
        notify(
          'info',
          'Yönetici Onayı Bekleniyor',
          res.message || 'Personel hesabınız şirket yöneticinizin onayına gönderildi.'
        );
        setLoginForm({ email: challenge.email, password: '' });
        switchMode('login');
        return;
      }
      if (!res.token || !res.user) {
        throw new Error('Oturum yanıtı alınamadı.');
      }
      setAuthToken(res.token);
      sessionStorage.removeItem('vp_view_mode');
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
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Crisp Pure White Enterprise Auth Form */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 bg-white border-r border-slate-200">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {ac.backHome}
          </button>

          <button onClick={onBack} className="flex items-center gap-2 cursor-pointer">
            <span className="w-7 h-7 rounded-lg bg-white text-zinc-950 border border-zinc-200 flex items-center justify-center font-extrabold text-sm shadow-xs">
              V
            </span>
            <span className="font-display font-extrabold text-base text-[#059669]">varlıkpro</span>
          </button>
        </div>

        <div className="max-w-md w-full mx-auto py-10 space-y-6">
          {challenge ? (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                  {challenge.purpose === 'reset' ? (
                    <KeyRound className="w-5 h-5" />
                  ) : (
                    <MailCheck className="w-5 h-5" />
                  )}
                </div>
                <h2 className="text-2xl font-bold text-slate-950">
                  {challenge.purpose === 'reset' ? 'Şifre Sıfırlama Kodu' : 'E-posta Doğrulama'}
                </h2>
                <p className="text-sm text-slate-500">
                  <strong className="text-slate-900">{challenge.email}</strong> adresine gönderilen 6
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
                    className="h-12 text-center font-mono text-lg font-bold rounded-lg bg-slate-50 border border-slate-300 text-slate-950 focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                ))}
              </div>

              {challenge.purpose === 'reset' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Yeni Şifre *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="En az 6 karakter"
                      className="w-full h-10 pl-3 pr-10 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {otpError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {otpError}
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  Kalan süre: {formatCountdown(expiresLeft)}
                </span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
                  {resendCooldown > 0 ? `Tekrar gönder (${resendCooldown}s)` : 'Kodu tekrar gönder'}
                </button>
              </div>

              <button
                disabled={loading || expiresLeft <= 0}
                type="submit"
                className="w-full h-10 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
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
                className="w-full text-center text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                ← Farklı e-posta ile dene
              </button>
            </form>
          ) : (
            <>
              {mode !== 'forgot' && (
                <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`h-9 rounded-md text-xs font-semibold transition cursor-pointer ${
                      mode === 'login'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {ac.loginTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`h-9 rounded-md text-xs font-semibold transition cursor-pointer ${
                      mode === 'register'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {ac.registerTab}
                  </button>
                </div>
              )}

              {mode === 'forgot' ? (
                <form onSubmit={handleForgot} className="space-y-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-950">Şifremi Unuttum</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Kayıtlı e-posta adresinizi girin, 6 haneli şifre sıfırlama kodu gönderelim.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kayıtlı E-posta
                    </label>
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="ad.soyad@sirketiniz.com"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Gönderiliyor...' : 'Sıfırlama Kodu Gönder'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full text-center text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    ← Giriş ekranına dön
                  </button>
                </form>
              ) : mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-950">{ac.loginTitle}</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      {ac.loginSubtitle}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {ac.emailOrPhone}
                    </label>
                    <input
                      type="text"
                      required
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      placeholder="ad.soyad@sirketiniz.com / 0555 555 55 55"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">{ac.password}</label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(loginForm.email);
                          switchMode('forgot');
                        }}
                        className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                      >
                        {ac.forgotLink}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginForm.password}
                        onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                        placeholder="••••••••"
                        className="w-full h-10 pl-3 pr-10 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-[#059669]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {loading ? '...' : ac.loginBtn}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-950">
                      {!hasUsers ? ac.regFounderTitle : ac.regTitle}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      {ac.regSubtitle}
                    </p>
                  </div>

                  {/* Hesap Türü Seçimi (Şirket / Yönetici vs Personel) */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Hesap Türü *
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setRegRole('admin')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          regRole === 'admin'
                            ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 text-[#059669]" />
                        <span>Şirket / Yönetici</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegRole('staff')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          regRole === 'staff'
                            ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5 text-blue-600" />
                        <span>Personel</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {regRole === 'admin'
                        ? 'Şirket yöneticisi olarak tüm modüllere, raporlara ve ekip yönetimine tam erişim.'
                        : 'Personel olarak yalnızca zimmet, demirbaş görüntüleme, sayım ve talep/arıza ekranlarına erişim.'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {ac.fullName}
                    </label>
                    <input
                      required
                      value={regForm.full_name}
                      onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                      placeholder="Örn: Ahmet Yılmaz"
                      className="w-full h-10 px-3 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  {regRole === 'admin' ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {ac.companyName}
                      </label>
                      <input
                        required
                        value={regForm.company_name}
                        onChange={(e) => setRegForm({ ...regForm, company_name: e.target.value })}
                        placeholder="Örn: Anadolu Lojistik A.Ş."
                        className="w-full h-10 px-3 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Şirket Davet Kodu *
                      </label>
                      <input
                        required
                        value={regForm.invite_code}
                        onChange={(e) =>
                          setRegForm({ ...regForm, invite_code: e.target.value.toUpperCase() })
                        }
                        placeholder="Örn: VP-7F2A9C"
                        className="w-full h-10 px-3 text-sm font-mono uppercase tracking-wider rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        Yöneticinizin Kullanıcılar panelinden paylaştığı davet kodunu girin.
                      </p>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {ac.email}
                      </label>
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        placeholder="ad.soyad@sirketiniz.com"
                        className="w-full h-10 px-3 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {ac.phone}
                      </label>
                      <input
                        type="tel"
                        required
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: formatPhoneInput(e.target.value) })}
                        placeholder="0555 555 55 55"
                        className="w-full h-10 px-3 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {ac.password} *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        placeholder="En az 6 karakter"
                        className="w-full h-10 pl-3 pr-10 text-sm rounded-lg bg-white border border-slate-300 text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-[#059669]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Compact Mobile-only Package Selector + Desktop Selected Pill (Admin only) */}
                  {regRole === 'admin' && (
                    <>
                  <div className="lg:hidden pt-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Paket Seçimi *</label>
                      <button
                        type="button"
                        onClick={() => setBillingCycle((c) => (c === 'monthly' ? 'yearly' : 'monthly'))}
                        className="text-[11px] font-semibold text-[#059669] cursor-pointer"
                      >
                        {billingCycle === 'yearly' ? 'Yıllık (-%20)' : 'Aylık'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {PLAN_TIERS.map((tier) => {
                        const active = selectedPlan === tier.id;
                        const price = billingCycle === 'yearly' ? tier.yearlyMonthlyPrice : tier.monthlyPrice;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => setSelectedPlan(tier.id)}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                              active ? 'border-[#059669] bg-emerald-50/70 ring-1 ring-[#059669]/30' : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-950">{tier.name}</span>
                                {tier.badge && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#059669]/15 text-[#047857]">
                                    {tier.badge}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-extrabold text-[#059669]">
                                ₺{price.toLocaleString('tr-TR')}/ay
                              </div>
                            </div>
                            <div className="text-[11px] text-slate-600 mt-1">
                              {tier.features.slice(0, 2).join(' · ')}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="hidden lg:flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-50/80 border border-emerald-200 text-xs">
                    <span className="text-slate-600">Seçili Paket:</span>
                    <span className="font-bold text-[#047857]">
                      {getPlanTier(selectedPlan).name} · ₺
                      {(billingCycle === 'yearly'
                        ? getPlanTier(selectedPlan).yearlyMonthlyPrice
                        : getPlanTier(selectedPlan).monthlyPrice
                      ).toLocaleString('tr-TR')}/ay
                    </span>
                  </div>
                    </>
                  )}

                  <button
                    disabled={loading}
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {loading
                      ? '...'
                      : regRole === 'staff'
                        ? 'Personel Hesabı Oluştur'
                        : `${ac.createBtn} · ${getPlanTier(selectedPlan).name} (₺${(billingCycle === 'yearly'
                            ? getPlanTier(selectedPlan).yearlyMonthlyPrice
                            : getPlanTier(selectedPlan).monthlyPrice
                          ).toLocaleString('tr-TR')}/ay)`}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-center text-slate-500 leading-relaxed">
                    Devam ederek{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('terms')}
                      className="text-slate-800 underline font-semibold cursor-pointer"
                    >
                      Kullanım Koşulları
                    </button>{' '}
                    ve{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('kvkk')}
                      className="text-slate-800 underline font-semibold cursor-pointer"
                    >
                      KVKK Aydınlatma Metni
                    </button>
                    ’ni kabul etmiş olursunuz.
                  </p>
                </form>
              )}

              {demoEnabled && (
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Kurulum yapmadan incelemek ister misiniz?</span>
                  <button
                    disabled={loading}
                    onClick={() => quickDemo('admin')}
                    className="font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Canlı Demo
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="text-[11px] text-slate-400 flex items-center justify-between">
          <span>© {new Date().getFullYear()} VarlıkPro</span>
          <span>6698 Sayılı KVKK Uyumlu</span>
        </div>
      </div>

      {/* Right: Deep Kolekto #0F1419 Column (3-Tier Package Picker on Register, Security Assurance otherwise) */}
      <div className="relative overflow-hidden hidden lg:flex lg:col-span-5 bg-[#0F1419] text-white p-8 xl:p-10 flex-col justify-between">
        <div className="pointer-events-none absolute inset-0 hero-grid-bg opacity-30" />
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl animate-blob-drift"
          style={{ backgroundColor: 'var(--vp-accent-soft)' }}
        />
        <div className="relative z-10 flex-1 flex flex-col justify-between">
        {mode === 'register' && !challenge && regRole === 'staff' ? (
          <div className="space-y-6 my-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/25 text-xs font-semibold text-blue-300">
              <Users className="w-3.5 h-3.5" />
              Personel Hesabı · Ek Paket Gerekmez
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold leading-snug text-white">
                Ekibinizle uyumlu, sade ve yetkili erişim.
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Şirket paketi ve faturalandırma yöneticiniz tarafından yönetilir. Personel hesabınızla yalnızca günlük operasyon ekranlarına erişirsiniz.
              </p>
            </div>
            <div className="space-y-3">
              {[
                {
                  title: 'Demirbaş & QR Görüntüleme',
                  desc: 'Şirket varlıklarını ve QR etiketlerini inceleyebilirsiniz.'
                },
                {
                  title: 'Zimmet & Teslim Takibi',
                  desc: 'Üzerinizdeki zimmetleri ve teslim durumlarını takip edin.'
                },
                {
                  title: 'Fiziksel Sayım & Talep / Arıza',
                  desc: 'Sayım oturumlarına katılın, donanım talebi veya arıza kaydı açın.'
                }
              ].map((item, idx) => (
                <div
                  key={`staff-card-${item.title}`}
                  style={{
                    animation: `planCardEnter 0.48s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 110}ms both`
                  }}
                  className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-1"
                >
                  <div className="text-sm font-semibold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                    {item.title}
                  </div>
                  <p className="text-xs text-zinc-400 pl-6">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : mode === 'register' && !challenge ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
                <Sparkles className="w-4 h-4 text-[#34D399]" />
                Şirketinize Uygun Paketi Seçin
              </div>
              <div className="inline-flex items-center rounded-lg bg-white/[0.06] p-0.5 border border-white/10 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-[#059669] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Aylık
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    billingCycle === 'yearly'
                      ? 'bg-[#059669] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Yıllık (-%20)
                </button>
              </div>
            </div>

            <div className="space-y-3 my-auto py-4">
              {PLAN_TIERS.map((tier, idx) => {
                const active = selectedPlan === tier.id;
                const price = billingCycle === 'yearly' ? tier.yearlyMonthlyPrice : tier.monthlyPrice;
                return (
                  <button
                    key={`${regRole}-${tier.id}`}
                    type="button"
                    onClick={() => setSelectedPlan(tier.id)}
                    style={{
                      animation: `planCardEnter 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 120}ms both`
                    }}
                    className={`w-full text-left rounded-xl p-4 border transition cursor-pointer ${
                      active
                        ? 'border-[#34D399] bg-[#059669]/15 ring-2 ring-[#34D399]/25'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            active
                              ? 'border-[#34D399] bg-[#059669] text-white'
                              : 'border-zinc-500 bg-transparent'
                          }`}
                        >
                          {active && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="text-sm font-bold text-white">{tier.name}</span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                          {tier.tierLabel}
                        </span>
                        {tier.badge && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#059669]/25 text-[#34D399]">
                            {tier.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base font-extrabold text-white">
                          ₺{price.toLocaleString('tr-TR')}
                        </span>
                        <span className="text-[10px] text-zinc-400">/ay</span>
                      </div>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 pl-6">
                      {tier.features.map((f) => (
                        <div key={f} className="text-[11px] text-zinc-200 flex items-center gap-1.5">
                          <Check className="w-3 h-3 text-[#34D399] shrink-0" />
                          <span className="truncate">{f}</span>
                        </div>
                      ))}
                      {tier.missingFeatures.map((m) => (
                        <div key={m} className="text-[11px] text-zinc-500 flex items-center gap-1.5 line-through">
                          <X className="w-3 h-3 text-zinc-600 shrink-0" />
                          <span className="truncate">{m}</span>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-400">VarlıkPro Kurumsal Envanter Platformu · İstediğiniz an paket değiştirebilirsiniz.</div>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-[#059669]" />
              Kurumsal Güvenlik & Denetim Standardı
            </div>

            <div className="space-y-6">
              <h3 className="text-3xl font-bold leading-tight text-white">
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
                    className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/70 flex items-start gap-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-xs text-slate-400">VarlıkPro Kurumsal Envanter Platformu</div>
          </>
        )}
        </div>
      </div>

      <LegalModal doc={legalDoc} forceLight onClose={() => setLegalDoc(null)} />
    </div>
  );
}
