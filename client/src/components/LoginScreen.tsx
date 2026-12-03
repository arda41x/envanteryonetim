import { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import type { CompanySettings } from '../types';

export function LoginScreen({
  settings,
  onLogin
}: {
  settings: CompanySettings | null;
  onLogin: () => void;
}) {
  const [email, setEmail] = useState('arda.kaya@kuzeytek.com.tr');
  const [password, setPassword] = useState('••••••••••••');

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden border-r border-zinc-800 p-12 flex-col justify-between bg-gradient-to-br from-zinc-950 via-zinc-900 to-blue-950/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-extrabold text-sm tracking-tight text-white shadow-lg shadow-blue-600/30">
            VP
          </div>
          <div>
            <div className="font-display font-bold text-base tracking-tight">VarlıkPro</div>
            <div className="text-[11px] text-zinc-400">Enterprise Asset & Inventory OS</div>
          </div>
        </div>

        <div className="max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            ISO 55001 Varlık Yönetimi Uyumlu
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
            Tüm şubelerdeki demirbaş, zimmet ve stok hareketleri tek merkezde.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Gerçek zamanlı amortisman hesaplama, QR etiketleme, resmi zimmet tutanakları ve kritik
            stok takibi ile kurumsal varlıklarınızı tam kontrol altında tutun.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-800/80">
            <div>
              <div className="text-xl font-bold text-white tabular-nums">3 Şube</div>
              <div className="text-[11px] text-zinc-500">Merkez & Depolar</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white tabular-nums">%100</div>
              <div className="text-[11px] text-zinc-500">Denetim İzlenebilirliği</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white tabular-nums">QR + PDF</div>
              <div className="text-[11px] text-zinc-500">Tutanak & Etiket</div>
            </div>
          </div>
        </div>

        <div className="text-xs text-zinc-500">
          {settings?.company_name || 'Kuzey Teknoloji ve Danışmanlık A.Ş.'} · Kurumsal Portal
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-7">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-400 mb-2">
              <Lock className="w-3.5 h-3.5" /> Kurumsal Oturum Açma
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Tekrar Hoş Geldiniz</h2>
            <p className="text-xs text-zinc-400 mt-1">
              VarlıkPro yönetim paneline erişmek için kurumsal hesabınızla devam edin.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onLogin();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Kurumsal E-posta
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Şifre</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-blue-600/20"
            >
              Panele Giriş Yap
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="text-center text-[11px] text-zinc-500">
            SSO / Kurumsal Active Directory ile korunmaktadır.
          </div>
        </div>
      </div>
    </div>
  );
}
