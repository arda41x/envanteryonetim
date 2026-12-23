import { useState } from 'react';
import { CheckCircle2, Clock, FileText, Plus, RotateCcw, UserCheck } from 'lucide-react';
import type { Asset, Assignment, CompanySettings, Employee } from '../types';
import { api } from '../api';
import { Modal } from '../components/Modal';
import { SignatureConfirmModal } from '../components/SignatureConfirmModal';
import { ZimmetTutanagiModal } from '../components/ZimmetTutanagiModal';
import { useToast } from '../components/Toast';

export function AssignmentsPage({
  assignments,
  assets,
  employees,
  settings,
  isAdmin = false,
  onRefresh,
  onOpenAsset
}: {
  assignments: Assignment[];
  assets: Asset[];
  employees: Employee[];
  settings: CompanySettings | null;
  isAdmin?: boolean;
  onRefresh: () => Promise<void>;
  onOpenAsset: (id: number) => void;
}) {
  const { notify } = useToast();
  const [filter, setFilter] = useState<'active' | 'returned' | 'all'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [returnTarget, setReturnTarget] = useState<Assignment | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Assignment | null>(null);
  const [receipt, setReceipt] = useState<Assignment | null>(null);
  const [saving, setSaving] = useState(false);

  const availableAssets = assets.filter((a) => a.status === 'available');

  const [form, setForm] = useState({
    asset_id: '',
    employee_id: '',
    assigned_date: new Date().toISOString().slice(0, 10),
    condition_on_assign: 'Sorunsuz / Çalışır Durumda',
    notes: ''
  });

  const [returnForm, setReturnForm] = useState({
    condition_on_return: 'Sorunsuz / Eksiksiz Teslim Alındı',
    notes: ''
  });

  const filtered = assignments.filter((z) => (filter === 'all' ? true : z.status === filter));

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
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
      notify('success', 'Zimmet oluşturuldu', 'Demirbaş seçilen personele teslim edildi.');
      await onRefresh();
    } catch (err) {
      notify('error', 'Zimmet hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmWithSignature(id: number, signatureData: string) {
    try {
      await api.confirmAssignment(id, signatureData);
      notify(
        'success',
        'Zimmet dijital imzayla onaylandı',
        'Teslim onayı ve dijital imza zimmet tutanağına kaydedildi.'
      );
      await onRefresh();
    } catch (err) {
      notify('error', 'Onaylanamadı', err instanceof Error ? err.message : undefined);
    }
  }

  async function handleReturnSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!returnTarget) return;
    setSaving(true);
    try {
      await api.returnAssignment(returnTarget.id, returnForm);
      notify(
        'success',
        'Zimmet iade alındı',
        `${returnTarget.asset_code} tekrar depoda müsait durumuna geçti.`
      );
      setReturnTarget(null);
      await onRefresh();
    } catch (err) {
      notify('error', 'İade hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            {isAdmin ? 'Zimmet Yönetimi' : 'Zimmetlerim'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isAdmin
              ? 'Aktif personel zimmetleri, iade süreçleri ve resmi teslim tutanakları'
              : 'Üzerinize zimmetlenmiş demirbaşlar, dijital imza onayı ve tutanaklarınız'}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] hover:bg-zinc-800 dark:hover:bg-blue-700 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Zimmet Ver
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl w-fit border border-zinc-200/80 dark:border-zinc-800">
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
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filter === key
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50/90 dark:bg-[#0F1419]/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Demirbaş</th>
                <th className="px-4 py-3">Zimmetli Personel</th>
                <th className="px-4 py-3">Tarih</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {filtered.map((z) => (
                <tr key={z.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onOpenAsset(z.asset_id)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="font-mono font-bold text-[#059669] dark:text-[#34D399] group-hover:underline">
                        {z.asset_code}
                      </div>
                      <div className="font-semibold text-zinc-950 dark:text-zinc-100">
                        {z.asset_name}
                      </div>
                      <div className="text-[11px] text-zinc-400 font-mono">{z.asset_serial}</div>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      {z.employee_name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {z.employee_department} · {z.employee_no}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-zinc-600 dark:text-zinc-300">
                    <div>Teslim: {z.assigned_date}</div>
                    {z.returned_date && (
                      <div className="text-emerald-600 dark:text-emerald-400 font-medium">
                        İade: {z.returned_date}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {z.status === 'active' ? (
                      <div className="flex flex-col items-start gap-1">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          Aktif
                        </span>
                        {z.confirmation_status === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" /> Teslim Onaylı
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            <Clock className="w-3 h-3" /> Onay Bekliyor
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">
                        İade Alındı
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {z.status === 'active' && z.confirmation_status !== 'confirmed' && (
                        <button
                          onClick={() => setConfirmTarget(z)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-950 border border-emerald-200/80 dark:border-emerald-900 transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          İmzala & Onayla
                        </button>
                      )}
                      <button
                        onClick={() => setReceipt(z)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Tutanak
                      </button>
                      {isAdmin && z.status === 'active' && (
                        <button
                          onClick={() => {
                            setReturnForm({
                              condition_on_return: 'Sorunsuz / Eksiksiz Teslim Alındı',
                              notes: ''
                            });
                            setReturnTarget(z);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-950 border border-amber-200/70 dark:border-amber-900 transition cursor-pointer"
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
                  <td colSpan={5} className="px-4 py-12 text-center text-zinc-400">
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
        title="Yeni Zimmet Teslimi"
        subtitle="Depodaki müsait bir demirbaşı seçili personele zimmetleyin"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          {availableAssets.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs">
              Şu an depoda müsait demirbaş bulunmuyor.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Müsait Demirbaş *
                </label>
                <select
                  required
                  value={form.asset_id}
                  onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                >
                  <option value="">Demirbaş seçiniz...</option>
                  {availableAssets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.name} ({a.branch})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Teslim Alacak Personel *
                </label>
                <select
                  required
                  value={form.employee_id}
                  onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                >
                  <option value="">Personel seçiniz...</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} — {e.department} ({e.branch})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Teslim Tarihi
                  </label>
                  <input
                    type="date"
                    value={form.assigned_date}
                    onChange={(e) => setForm({ ...form, assigned_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Fiziksel Durum
                  </label>
                  <select
                    value={form.condition_on_assign}
                    onChange={(e) => setForm({ ...form, condition_on_assign: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                  >
                    <option>Sıfır / Kutulu</option>
                    <option>Sorunsuz / Çalışır Durumda</option>
                    <option>Kozmetik Çizik Mevcut</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Aksesuar & Teslim Notu
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Şarj adaptörü, çanta, mouse vb. aksesuar detayları"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  disabled={saving}
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] hover:bg-zinc-800 dark:hover:bg-blue-700 cursor-pointer"
                >
                  {saving ? 'Kaydediliyor...' : 'Zimmeti Onayla'}
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>

      {/* Custom Return Modal (No window.prompt!) */}
      <Modal
        open={!!returnTarget}
        onClose={() => setReturnTarget(null)}
        title="Zimmet İade İşlemi"
        subtitle={
          returnTarget
            ? `${returnTarget.asset_code} — ${returnTarget.asset_name} (${returnTarget.employee_name})`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              İade Teslim Durumu
            </label>
            <select
              value={returnForm.condition_on_return}
              onChange={(e) =>
                setReturnForm({ ...returnForm, condition_on_return: e.target.value })
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            >
              <option>Sorunsuz / Eksiksiz Teslim Alındı</option>
              <option>Formatlandı / Yeniden Kullanıma Hazır</option>
              <option>Aksesuar Eksik / Kontrol Gerekli</option>
              <option>Hasarlı / Servise Yönlendirilecek</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              İade Notu (Opsiyonel)
            </label>
            <textarea
              rows={2}
              value={returnForm.notes}
              onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
              placeholder="İade sebebi veya kontrol notu..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              disabled={saving}
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer"
            >
              {saving ? 'İşleniyor...' : 'Depoya İade Al'}
            </button>
          </div>
        </form>
      </Modal>

      <SignatureConfirmModal
        assignment={confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmWithSignature}
      />

      <ZimmetTutanagiModal
        assignment={receipt}
        settings={settings}
        onClose={() => setReceipt(null)}
      />
    </div>
  );
}
