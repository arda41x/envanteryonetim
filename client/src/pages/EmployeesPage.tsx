import { useState } from 'react';
import { formatPhoneInput } from '../utils/formatInputs';
import {
  Building2,
  ClipboardCheck,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  Users
} from 'lucide-react';
import type { Asset, CompanySettings, Employee } from '../types';
import { api, formatTRY, getOrgLists } from '../api';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function EmployeesPage({
  employees,
  assets,
  selectedBranch,
  isAdmin,
  settings,
  onRefresh,
  onOpenAsset
}: {
  employees: Employee[];
  assets: Asset[];
  selectedBranch: string;
  isAdmin: boolean;
  settings: CompanySettings | null;
  onRefresh: () => Promise<void>;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const { branches, departments } = getOrgLists(settings);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [offboardTarget, setOffboardTarget] = useState<Employee | null>(null);
  const [offboardNote, setOffboardNote] = useState('');
  const [offboarding, setOffboarding] = useState(false);
  const [form, setForm] = useState({
    employee_no: '',
    full_name: '',
    department: departments[0] || 'Bilgi Teknolojileri',
    branch: branches[0] || 'İstanbul Merkez',
    title: '',
    email: '',
    phone: ''
  });

  const filtered = employees.filter((e) =>
    selectedBranch === 'all' ? true : e.branch === selectedBranch
  );

  function openCreate() {
    setEditing(null);
    setForm({
      employee_no: '',
      full_name: '',
      department: departments[0] || 'Bilgi Teknolojileri',
      branch: selectedBranch !== 'all' ? selectedBranch : branches[0] || 'İstanbul Merkez',
      title: '',
      email: '',
      phone: ''
    });
    setOpen(true);
  }

  function openEdit(emp: Employee) {
    setEditing(emp);
    setForm({
      employee_no: emp.employee_no,
      full_name: emp.full_name,
      department: emp.department,
      branch: emp.branch,
      title: emp.title,
      email: emp.email,
      phone: emp.phone || ''
    });
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editing) {
        const updated = await api.updateEmployee(editing.id, form);
        notify('success', 'Personel güncellendi', updated.full_name);
      } else {
        const created = await api.createEmployee(form);
        notify('success', 'Personel eklendi', `${created.full_name} (${created.employee_no})`);
      }
      setOpen(false);
      setEditing(null);
      await onRefresh();
    } catch (err) {
      notify('error', 'İşlem başarısız', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteEmployee(deleteTarget.id);
      notify('success', 'Personel silindi', deleteTarget.full_name);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify('error', 'Silinemedi', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleOffboard() {
    if (!offboardTarget) return;
    setOffboarding(true);
    try {
      const res = await api.offboardEmployee(offboardTarget.id, offboardNote);
      notify(
        'success',
        'İşten çıkış iadesi tamamlandı',
        `${offboardTarget.full_name} üzerindeki ${res.returnedCount} demirbaş depoya alındı.`
      );
      setOffboardTarget(null);
      setOffboardNote('');
      await onRefresh();
    } catch (err) {
      notify('error', 'İade alınamadı', err instanceof Error ? err.message : undefined);
    } finally {
      setOffboarding(false);
    }
  }

  const offboardAssets = offboardTarget
    ? assets.filter((a) => a.assigned_employee_id === offboardTarget.id && a.status === 'assigned')
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Personel & Zimmet Yükü
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Çalışan bazlı zimmet adedi ve toplam zimmetli varlık tutarı ({filtered.length} kişi)
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Personel
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] py-14 text-center space-y-3">
          <Users className="w-8 h-8 text-zinc-400 mx-auto" />
          <div>
            <div className="text-sm font-bold text-zinc-900 dark:text-white">
              Henüz personel kaydı bulunmuyor
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Demirbaş zimmetleyebilmek için önce çalışanlarınızı ekleyin.
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> İlk Personeli Ekle
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((emp) => {
            const initials = emp.full_name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            async function handleOffboard() {
    if (!offboardTarget) return;
    setOffboarding(true);
    try {
      const res = await api.offboardEmployee(offboardTarget.id, offboardNote);
      notify(
        'success',
        'İşten çıkış iadesi tamamlandı',
        `${offboardTarget.full_name} üzerindeki ${res.returnedCount} demirbaş depoya alındı.`
      );
      setOffboardTarget(null);
      setOffboardNote('');
      await onRefresh();
    } catch (err) {
      notify('error', 'İade alınamadı', err instanceof Error ? err.message : undefined);
    } finally {
      setOffboarding(false);
    }
  }

  const offboardAssets = offboardTarget
    ? assets.filter((a) => a.assigned_employee_id === offboardTarget.id && a.status === 'assigned')
    : [];

  return (
              <div
                key={emp.id}
                className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-zinc-900 dark:bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 truncate">
                        {emp.full_name}
                      </h3>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {emp.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                      {emp.employee_no}
                    </span>
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => openEdit(emp)}
                          title="Düzenle"
                          className="p-1 rounded-lg text-zinc-400 hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(emp)}
                          title="Sil"
                          className="p-1 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{emp.department}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>{emp.branch}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{emp.email}</span>
                  </div>
                  {emp.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="tabular-nums">{emp.phone}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOffboardNote('');
                      setOffboardTarget(emp);
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 px-2.5 py-1 rounded-lg transition cursor-pointer"
                    title="Zimmet Listesi & İşten Çıkış İadesi"
                  >
                    <Package className="w-3.5 h-3.5" />
                    {emp.asset_count ?? 0} Demirbaş · Kontrol
                  </button>
                  <span className="font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                    {formatTRY(emp.assigned_value ?? 0)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Personel Bilgilerini Düzenle' : 'Yeni Personel Kartı'}
        subtitle={
          editing
            ? `${editing.employee_no} sicil numaralı çalışan kaydı`
            : 'Zimmet teslim edebilmek için çalışan kaydı oluşturun'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Ad Soyad *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Sicil No (Opsiyonel)
              </label>
              <input
                value={form.employee_no}
                onChange={(e) => setForm({ ...form, employee_no: e.target.value })}
                placeholder="Otomatik PRS-XXX"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şube
              </label>
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              >
                {Array.from(new Set([...branches, form.branch].filter(Boolean))).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Departman *
              </label>
              <input
                required
                list="org-departments-list"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
              <datalist id="org-departments-list">
                {departments.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Unvan *
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                E-posta *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Telefon
              </label>
              <input
                type="tel"
                placeholder="555 555 55 55"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] cursor-pointer"
            >
              {editing ? 'Değişiklikleri Kaydet' : 'Personeli Kaydet'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!offboardTarget}
        onClose={() => setOffboardTarget(null)}
        title="Personel Zimmetleri & İşten Çıkış Kontrol Listesi"
        subtitle={
          offboardTarget
            ? `${offboardTarget.full_name} (${offboardTarget.employee_no}) · ${offboardTarget.department}`
            : ''
        }
        size="md"
      >
        {offboardTarget && (
          <div className="space-y-4">
            {offboardAssets.length === 0 ? (
              <div className="py-8 text-center space-y-2 text-xs text-zinc-500">
                <ClipboardCheck className="w-7 h-7 text-emerald-500 mx-auto" />
                <div className="font-semibold text-zinc-900 dark:text-white">
                  Bu personel üzerinde aktif zimmet bulunmuyor
                </div>
                <p>İşten çıkış veya departman değişikliği için tüm cihazlar temiz.</p>
              </div>
            ) : (
              <>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {offboardAssets.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => {
                        setOffboardTarget(null);
                        onOpenAsset(a.id);
                      }}
                      className="p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3 hover:border-blue-500/40 cursor-pointer transition"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-blue-500">
                          {a.code}
                        </div>
                        <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                          {a.name}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400">
                          SN: {a.serial_number}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular-nums shrink-0">
                        {formatTRY(a.purchase_price)}
                      </span>
                    </div>
                  ))}
                </div>

                {isAdmin && (
                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        İşten Çıkış / Toplu İade Notu
                      </label>
                      <input
                        value={offboardNote}
                        onChange={(e) => setOffboardNote(e.target.value)}
                        placeholder="Örn: Şarj adaptörü ve çantasıyla eksiksiz teslim alındı"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={offboarding}
                      onClick={handleOffboard}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {offboarding
                        ? 'İade Alınıyor...'
                        : `İşten Çıkış: Tüm ${offboardAssets.length} Zimmeti Depoya İade Al`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Personel Kaydını Sil"
        message={`${deleteTarget?.full_name} (${deleteTarget?.employee_no}) personel kaydını silmek istediğinize emin misiniz? Aktif zimmeti varsa önce iade alınmalıdır.`}
        confirmLabel="Sil"
        danger
      />
    </div>
  );
}
