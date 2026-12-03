import { useState } from 'react';
import { Building2, Mail, MapPin, Package, Phone, Plus } from 'lucide-react';
import type { Employee } from '../types';
import { api, formatTRY } from '../api';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function EmployeesPage({
  employees,
  selectedBranch,
  onRefresh
}: {
  employees: Employee[];
  selectedBranch: string;
  onRefresh: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    employee_no: '',
    full_name: '',
    department: 'Yazılım Mühendisliği',
    branch: 'İstanbul Merkez',
    title: '',
    email: '',
    phone: ''
  });

  const filtered = employees.filter((e) =>
    selectedBranch === 'all' ? true : e.branch === selectedBranch
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await api.createEmployee(form);
      setOpen(false);
      setForm({
        employee_no: '',
        full_name: '',
        department: 'Yazılım Mühendisliği',
        branch: 'İstanbul Merkez',
        title: '',
        email: '',
        phone: ''
      });
      notify('success', 'Personel eklendi', `${created.full_name} (${created.employee_no})`);
      await onRefresh();
    } catch (err) {
      notify('error', 'Personel eklenemedi', err instanceof Error ? err.message : undefined);
    }
  }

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
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Yeni Personel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((emp) => {
          const initials = emp.full_name
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          return (
            <div
              key={emp.id}
              className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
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
                <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">
                  {emp.employee_no}
                </span>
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

              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg">
                  <Package className="w-3.5 h-3.5" />
                  {emp.asset_count ?? 0} Demirbaş
                </span>
                <span className="font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {formatTRY(emp.assigned_value ?? 0)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni Personel Kartı"
        subtitle="Zimmet teslim edebilmek için çalışan kaydı oluşturun"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Ad Soyad *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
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
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Şube
              </label>
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option>İstanbul Merkez</option>
                <option>Ankara Şube</option>
                <option>İzmir Depo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Departman *
              </label>
              <input
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Unvan *
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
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
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Telefon
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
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
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-950 dark:bg-blue-600 cursor-pointer"
            >
              Personeli Kaydet
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
