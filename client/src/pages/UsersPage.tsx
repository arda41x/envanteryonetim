import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Inbox,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { api } from '../api';
import type { AuthUser, ContactInquiry, UserAccount } from '../types';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function UsersPage({ currentUser }: { currentUser: AuthUser | null }) {
  const { notify } = useToast();
  const [subTab, setSubTab] = useState<'accounts' | 'inquiries'>('accounts');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [regeneratingCode, setRegeneratingCode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [deleteInquiry, setDeleteInquiry] = useState<ContactInquiry | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    title: '',
    role: 'staff' as 'admin' | 'staff'
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uList, cList, set] = await Promise.all([
        api.getUsers(),
        api.getContactInquiries(),
        api.getSettings()
      ]);
      setUsers(uList);
      setInquiries(cList);
      setInviteCode(set.staff_invite_code || '');
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleCopyInvite() {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      notify('success', 'Davet kodu kopyalandı', inviteCode);
    } catch {
      notify('info', 'Davet Kodu', inviteCode);
    }
  }

  async function handleRegenerateInvite() {
    setRegeneratingCode(true);
    try {
      const res = await api.regenerateInviteCode();
      setInviteCode(res.staff_invite_code);
      notify('success', 'Davet kodu yenilendi', `Yeni kod: ${res.staff_invite_code}`);
    } catch (err) {
      notify('error', 'Kod yenilenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setRegeneratingCode(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await api.createUser(form);
      setAddOpen(false);
      setForm({ full_name: '', email: '', password: '', title: '', role: 'staff' });
      notify('success', 'Kullanıcı oluşturuldu', `${created.full_name} (${created.email})`);
      await loadAll();
    } catch (err) {
      notify('error', 'Kullanıcı eklenemedi', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function toggleRole(u: UserAccount) {
    const nextRole = u.role === 'admin' ? 'staff' : 'admin';
    try {
      await api.updateUserRole(u.id, nextRole);
      notify(
        'success',
        'Yetki güncellendi',
        `${u.full_name} artık ${nextRole === 'admin' ? 'Yönetici (Admin)' : 'Personel'}.`
      );
      await loadAll();
    } catch (err) {
      notify('error', 'Yetki değiştirilemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteUser(deleteTarget.id);
      notify('success', 'Kullanıcı silindi', deleteTarget.email);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      notify('error', 'Silinemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function setInquiryStatus(q: ContactInquiry, status: 'new' | 'reviewed' | 'replied') {
    try {
      await api.updateContactInquiry(q.id, status);
      notify('success', 'Talep durumu güncellendi');
      await loadAll();
    } catch (err) {
      notify('error', 'Güncellenemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function confirmDeleteInquiry() {
    if (!deleteInquiry) return;
    try {
      await api.deleteContactInquiry(deleteInquiry.id);
      notify('success', 'İletişim mesajı silindi');
      setDeleteInquiry(null);
      await loadAll();
    } catch (err) {
      notify('error', 'Silinemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleApprove(u: UserAccount) {
    try {
      await api.approveUser(u.id);
      notify('success', 'Personel onaylandı', `${u.full_name} artık sisteme giriş yapabilir.`);
      await loadAll();
    } catch (err) {
      notify('error', 'Onaylanamadı', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleReject(u: UserAccount) {
    try {
      await api.rejectUser(u.id);
      notify('info', 'Başvuru reddedildi', `${u.full_name} başvurusu reddedildi.`);
      await loadAll();
    } catch (err) {
      notify('error', 'Reddedilemedi', err instanceof Error ? err.message : undefined);
    }
  }

  const pendingUsers = users.filter((u) => u.approval_status === 'pending');
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const staffCount = users.filter((u) => u.role === 'staff').length;
  const newInquiryCount = inquiries.filter((q) => q.status === 'new').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">
            Kullanıcılar, Yetkiler & Web İletişim Kutusu
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Ekip hesaplarını oluşturun, yetki atayın ve web sitesinden gelen iletişim/teklif taleplerini yönetin
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-[#059669] hover:bg-zinc-800 dark:hover:bg-[#047857] transition cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Yeni Kullanıcı Ekle
        </button>
      </div>

      {/* Şirket Personel Davet Kodu Kartı */}
      <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#161C24] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <div className="text-xs font-bold text-zinc-950 dark:text-white">
              Şirket Personel Davet Kodu
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Dışarıdan yetkisiz kayıtları önlemek için personel kayıt olurken bu kodu girmelidir.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <code className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/10 font-mono text-sm font-bold tracking-wider text-zinc-950 dark:text-white select-all">
            {inviteCode || '—'}
          </code>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Kopyala
          </button>
          <button
            type="button"
            disabled={regeneratingCode}
            onClick={handleRegenerateInvite}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-xs font-semibold text-blue-600 dark:text-blue-300 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regeneratingCode ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        </div>
      </div>

      {/* Onay Bekleyen Personel Başvuruları */}
      {pendingUsers.length > 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
              <Clock className="w-4 h-4 shrink-0" />
              Onay Bekleyen Personel Başvuruları ({pendingUsers.length})
            </div>
            <span className="text-[11px] text-amber-700/80 dark:text-amber-300/80">
              Onaylanan personel sisteme giriş yapabilir
            </span>
          </div>
          <div className="space-y-2">
            {pendingUsers.map((pu) => (
              <div
                key={pu.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-[#161C24] border border-amber-500/20"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                    {pu.full_name}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {pu.email} · Başvuru: {pu.created_at}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApprove(pu)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(pu)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reddet
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-white/[0.08] pb-3">
        <button
          onClick={() => setSubTab('accounts')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            subTab === 'accounts'
              ? 'bg-zinc-950 dark:bg-[#059669] text-white'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white bg-zinc-100/70 dark:bg-white/[0.04]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Kayıtlı Hesaplar ({users.length})
        </button>
        <button
          onClick={() => setSubTab('inquiries')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            subTab === 'inquiries'
              ? 'bg-zinc-950 dark:bg-[#059669] text-white'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white bg-zinc-100/70 dark:bg-white/[0.04]'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          Web İletişim Talepleri ({inquiries.length})
          {newInquiryCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500 text-white">
              {newInquiryCount} yeni
            </span>
          )}
        </button>
      </div>

      {subTab === 'accounts' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
              <div className="text-xs text-zinc-500">Toplam Hesap</div>
              <div className="text-2xl font-extrabold text-zinc-950 dark:text-white mt-1 tabular-nums">
                {users.length}
              </div>
            </div>
            <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
              <div className="text-xs text-zinc-500">Yönetici (Admin)</div>
              <div className="text-2xl font-extrabold text-blue-500 mt-1 tabular-nums">{adminCount}</div>
            </div>
            <div className="bg-white dark:bg-[#161C24] rounded-2xl p-4 border border-zinc-200/90 dark:border-white/[0.08]">
              <div className="text-xs text-zinc-500">Personel</div>
              <div className="text-2xl font-extrabold text-emerald-500 mt-1 tabular-nums">
                {staffCount}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-50/90 dark:bg-[#0F1419]/60 border-b border-zinc-200 dark:border-white/[0.07] text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Kullanıcı</th>
                    <th className="px-4 py-3">Şirket / Unvan</th>
                    <th className="px-4 py-3">Yetki Rolü</th>
                    <th className="px-4 py-3">Kayıt Tarihi</th>
                    <th className="px-4 py-3 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">
                        Kullanıcılar yükleniyor...
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isSelf = currentUser?.id === u.id;
                      return (
                        <tr key={u.id} className="hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3">
                            <div className="font-bold text-zinc-950 dark:text-white flex items-center gap-2">
                              {u.full_name}
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 text-[10px] font-bold">
                                  Siz
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono">{u.email}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-zinc-800 dark:text-zinc-200 font-medium">
                              {u.company_name}
                            </div>
                            <div className="text-[11px] text-zinc-400">{u.title || 'Personel'}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {u.role === 'admin' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                <ShieldCheck className="w-3 h-3" /> Yönetici (Admin)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-500/15 text-zinc-400 border border-zinc-500/25">
                                <UserCheck className="w-3 h-3" /> Personel
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-zinc-400 tabular-nums whitespace-nowrap">
                            {u.created_at}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => toggleRole(u)}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.12] text-zinc-800 dark:text-zinc-200 transition cursor-pointer"
                              >
                                {u.role === 'admin' ? 'Personel Yap' : 'Yönetici Yap'}
                              </button>
                              {!isSelf && (
                                <button
                                  onClick={() => setDeleteTarget(u)}
                                  title="Hesabı Sil"
                                  className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                  {!loading && users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">
                        <Users className="w-5 h-5 mx-auto mb-1" />
                        Kayıtlı kullanıcı bulunmuyor.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] py-14 text-center">
              <Inbox className="w-7 h-7 text-zinc-500 mx-auto mb-2" />
              <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                Henüz web iletişim talebi yok
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Ana sayfadaki iletişim formundan gönderilen mesajlar burada canlı olarak listelenir.
              </p>
            </div>
          ) : (
            inquiries.map((q) => (
              <div
                key={q.id}
                className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-zinc-950 dark:text-white">
                      {q.full_name}
                    </span>
                    {q.company && q.company !== '-' && (
                      <span className="text-xs text-zinc-400">· {q.company}</span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        q.status === 'replied'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                          : q.status === 'reviewed'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                            : 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                      }`}
                    >
                      {q.status === 'replied'
                        ? 'Yanıtlandı'
                        : q.status === 'reviewed'
                          ? 'İncelendi'
                          : 'Yeni'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                    <a
                      href={`mailto:${q.email}`}
                      className="inline-flex items-center gap-1 text-blue-400 hover:underline font-mono"
                    >
                      <Mail className="w-3 h-3" /> {q.email}
                    </a>
                    <span className="tabular-nums">{q.created_at}</span>
                  </div>
                  {q.message && (
                    <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-2 leading-relaxed bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.06] rounded-xl p-3">
                      {q.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {q.status !== 'replied' && (
                    <button
                      onClick={() => setInquiryStatus(q, 'replied')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Yanıtlandı
                    </button>
                  )}
                  {q.status === 'new' && (
                    <button
                      onClick={() => setInquiryStatus(q, 'reviewed')}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.12] cursor-pointer"
                    >
                      İncelendi
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteInquiry(q)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="Mesajı Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Yeni Kullanıcı Hesabı Oluştur"
        subtitle="Ekip arkadaşınız için doğrudan giriş hesabı tanımlayın"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Ad Soyad *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Örn. Selin Demir"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                E-posta Adresi *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="selin@sirketiniz.com"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Başlangıç Şifresi *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="En az 6 karakter"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Yetki Rolü
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'staff' })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                <option value="staff">Personel</option>
                <option value="admin">Yönetici (Admin)</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Unvan / Pozisyon
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Örn. Depo Sorumlusu, BT Uzmanı"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              disabled={saving}
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] cursor-pointer"
            >
              {saving ? 'Oluşturuluyor...' : 'Hesabı Oluştur'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Kullanıcı Hesabını Sil"
        message={`${deleteTarget?.full_name} (${deleteTarget?.email}) hesabını ve aktif oturumlarını kalıcı olarak silmek istediğinize emin misiniz?`}
        confirmLabel="Hesabı Sil"
        danger
      />

      <ConfirmModal
        open={!!deleteInquiry}
        onClose={() => setDeleteInquiry(null)}
        onConfirm={confirmDeleteInquiry}
        title="İletişim Talebini Sil"
        message={`${deleteInquiry?.full_name} tarafından gönderilen iletişim mesajını silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        danger
      />
    </div>
  );
}
