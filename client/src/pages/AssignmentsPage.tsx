import { useState } from 'react';
import {
  FileText,
  Plus,
  RotateCcw,
  UserCheck
} from 'lucide-react';
import type { Asset, Assignment, Employee } from '../types';
import { api } from '../api';
import { Modal } from '../components/Modal';
import { ZimmetTutanagiModal } from '../components/ZimmetTutanagiModal';

export function AssignmentsPage({
  assignments,
  assets,
  employees,
  onRefresh
}: {
  assignments: Assignment[];
  assets: Asset[];
  employees: Employee[];
  onRefresh: () => Promise<void>;
}) {
  const [filter, setFilter] = useState<'all' | 'active' | 'returned'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [receipt, setReceipt] = useState<Assignment | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const availableAssets = assets.filter((a) => a.status === 'available');

  const [form, setForm] = useState({
    asset_id: '',
    employee_id: '',
    assigned_date: new Date().toISOString().slice(0, 10),
    condition_on_assign: 'Sorunsuz / Çalışır Durumda',
    notes: ''
  });

  const filtered = assignments.filter((z) => (filter === 'all' ? true : z.status === filter));

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.createAssignment({
        asset_id: Number(form.asset_id),
        employee_id: Number(form.employee_id),
        assigned_date: form.assigned_date,
        condition_on_assign: form.condition_on_assign,
        notes: form.notes
      });
      setCreateOpen(false);
      setForm({
        asset_id: '',
        employee_id: '',
        assigned_date: new Date().toISOString().slice(0, 10),
        condition_on_assign: 'Sorunsuz / Çalışır Durumda',
        notes: ''
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Zimmet oluşturulamadı.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReturn(z: Assignment) {
    const note = window.prompt(
      `${z.asset_code} (${z.asset_name}) ürününü ${z.employee_name} adlı personelden iade alıyorsunuz.\nİade durumu notu:`,
      'Sorunsuz, eksiksiz teslim alındı'
    );
    if (note === null) return;
    await api.returnAssignment(z.id, { condition_on_return: note });
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Zimmet Yönetimi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Hangi demirbaş hangi personelde? Teslim et, iade al ve resmi zimmet tutanağı yazdır.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Yeni Zimmet Ver
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2">
        {(
          [
            ['active', 'Aktif Zimmetler'],
            ['returned', 'İade Alınanlar'],
            ['all', 'Tümü']
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              filter === key
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Demirbaş</th>
                <th className="px-4 py-3">Zimmetli Personel</th>
                <th className="px-4 py-3">Teslim Tarihi</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">Teslim Notu</th>
                <th className="px-4 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((z) => (
                <tr key={z.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-4 py-3.5">
                    <div className="font-mono text-xs font-bold text-indigo-700">
                      {z.asset_code}
                    </div>
                    <div className="font-semibold text-slate-900">{z.asset_name}</div>
                    <div className="text-xs text-slate-500 font-mono">{z.asset_serial}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                      {z.employee_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {z.employee_department} · {z.employee_title}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                    <div>Veriliş: {z.assigned_date}</div>
                    {z.returned_date && (
                      <div className="text-emerald-700 font-medium mt-0.5">
                        İade: {z.returned_date}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {z.status === 'active' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Aktif Zimmet
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        İade Alındı
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                    <div>{z.condition_on_assign}</div>
                    {z.notes && <div className="text-slate-400 truncate mt-0.5">{z.notes}</div>}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setReceipt(z)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Tutanak
                      </button>
                      {z.status === 'active' && (
                        <button
                          onClick={() => handleReturn(z)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          İade Al
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                    Bu filtrede zimmet kaydı bulunmuyor.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Assignment Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Personele Demirbaş Zimmetle"
        subtitle="Sadece depoda (müsait) durumdaki demirbaşlar zimmetlenebilir"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {availableAssets.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              Şu an depoda müsait demirbaş bulunmuyor. Önce yeni demirbaş ekleyin veya mevcut bir
              zimmeti iade alın.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Müsait Demirbaş *
                </label>
                <select
                  required
                  value={form.asset_id}
                  onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Demirbaş seçiniz...</option>
                  {availableAssets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.name} ({a.brand})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teslim Alacak Personel *
                </label>
                <select
                  required
                  value={form.employee_id}
                  onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Personel seçiniz...</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} — {e.department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teslim Tarihi
                  </label>
                  <input
                    type="date"
                    value={form.assigned_date}
                    onChange={(e) => setForm({ ...form, assigned_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teslim Durumu
                  </label>
                  <input
                    value={form.condition_on_assign}
                    onChange={(e) => setForm({ ...form, condition_on_assign: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Not</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Şarj adaptörü, çanta vb. aksesuar detayları"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  disabled={saving}
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Kaydediliyor...' : 'Zimmeti Onayla'}
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>

      <ZimmetTutanagiModal assignment={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
