import { Printer } from 'lucide-react';
import type { Assignment, CompanySettings } from '../types';
import { formatTRY } from '../api';
import { Modal } from './Modal';

export function ZimmetTutanagiModal({
  assignment,
  settings,
  onClose
}: {
  assignment: Assignment | null;
  settings: CompanySettings | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={!!assignment}
      onClose={onClose}
      title="Zimmet Teslim Tutanağı"
      subtitle="Kurumsal varlık teslim ve sorumluluk belgesi"
      size="lg"
    >
      {assignment && (
        <div className="space-y-5">
          <div className="printable-area border border-zinc-200 dark:border-zinc-700 rounded-xl p-7 bg-white text-zinc-900 space-y-6">
            <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-4">
              <div className="flex items-start gap-3.5">
                {settings?.company_logo_url && (
                  <img
                    src={settings.company_logo_url}
                    alt={settings.company_name}
                    className="w-12 h-12 rounded-lg object-contain border border-zinc-200 bg-white p-1 shrink-0"
                  />
                )}
                <div>
                  <div className="text-[11px] font-bold tracking-widest uppercase text-zinc-500">
                    {settings?.company_name || 'VarlıkPro Kurumsal A.Ş.'}
                  </div>
                  <h2 className="text-xl font-extrabold tracking-tight mt-0.5">
                    DEMİRBAŞ ZİMMET TUTANAĞI
                  </h2>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    {settings?.address || 'Merkez Ofis'} · VKN: {settings?.tax_no || '-'}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs tabular-nums">
                <div className="font-mono font-bold text-zinc-900 px-2.5 py-1 rounded bg-zinc-100 border border-zinc-200">
                  ZMT-{String(assignment.id).padStart(4, '0')}
                </div>
                <div className="text-zinc-500 mt-1.5">Teslim: {assignment.assigned_date}</div>
                {assignment.returned_date && (
                  <div className="text-emerald-700 font-semibold">
                    İade: {assignment.returned_date}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-zinc-50 rounded-xl p-3.5 border border-zinc-200/80">
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                  Teslim Alan Personel
                </div>
                <div className="text-sm font-bold text-zinc-900">{assignment.employee_name}</div>
                <div className="text-zinc-600 mt-0.5">
                  {assignment.employee_department} · {assignment.employee_title}
                </div>
                <div className="text-zinc-500 font-mono mt-0.5">
                  {assignment.employee_no} · {assignment.employee_email}
                </div>
              </div>
              <div className="bg-zinc-50 rounded-xl p-3.5 border border-zinc-200/80">
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                  Kayıt & Teslim Durumu
                </div>
                <div className="text-sm font-bold text-zinc-900">
                  {assignment.status === 'active' ? 'Aktif Zimmet' : 'Depoya İade Alındı'}
                </div>
                <div className="text-zinc-600 mt-0.5">
                  Teslim Hali: {assignment.condition_on_assign}
                </div>
                <div className="mt-0.5 font-semibold text-zinc-700">
                  Personel Onayı:{' '}
                  {assignment.confirmation_status === 'confirmed'
                    ? `Onaylandı (${assignment.confirmed_at || assignment.assigned_date})`
                    : 'Onay Bekliyor'}
                </div>
                {assignment.condition_on_return && (
                  <div className="text-emerald-700 mt-0.5">
                    İade Hali: {assignment.condition_on_return}
                  </div>
                )}
              </div>
            </div>

            <table className="w-full text-xs border border-zinc-200 rounded-lg overflow-hidden">
              <thead className="bg-zinc-100 text-left text-[11px] text-zinc-600">
                <tr>
                  <th className="px-3 py-2.5 border-b border-zinc-200">Demirbaş Kodu</th>
                  <th className="px-3 py-2.5 border-b border-zinc-200">Varlık / Marka / Model</th>
                  <th className="px-3 py-2.5 border-b border-zinc-200">Seri No</th>
                  <th className="px-3 py-2.5 border-b border-zinc-200 text-right">Fatura Değeri</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-3 font-mono font-bold text-zinc-900">
                    {assignment.asset_code}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-zinc-900">{assignment.asset_name}</div>
                    <div className="text-zinc-500">
                      {assignment.asset_brand} {assignment.asset_model} · {assignment.asset_branch}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono">{assignment.asset_serial}</td>
                  <td className="px-3 py-3 text-right font-bold tabular-nums">
                    {formatTRY(assignment.asset_price)}
                  </td>
                </tr>
              </tbody>
            </table>

            {assignment.notes && (
              <div className="text-xs bg-amber-50 border border-amber-200/80 rounded-lg p-3 text-zinc-700">
                <span className="font-semibold">Aksesuar ve Teslim Notu:</span> {assignment.notes}
              </div>
            )}

            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Yukarıda demirbaş numarası, marka, model ve seri numarası belirtilen kurumsal varlığı
              eksiksiz ve çalışır vaziyette teslim aldım. Görev sürem boyunca şirket bilgi güvenliği
              ve varlık koruma politikalarına uygun şekilde kullanacağımı; görev değişikliği veya
              işten ayrılma halinde eksiksiz olarak iade edeceğimi kabul ve taahhüt ederim.
            </p>

            <div className="grid grid-cols-2 gap-10 pt-4 text-center text-xs">
              <div>
                <div className="font-bold text-zinc-900">Teslim Eden Yetkili</div>
                <div className="text-zinc-500 mt-0.5">
                  {settings?.admin_name || 'Arda Kaya'} — {settings?.admin_role || 'Varlık Yöneticisi'}
                </div>
                <div className="border-b border-zinc-400 mt-10 mx-6" />
                <div className="text-[10px] text-zinc-400 mt-1">İmza / Tarih</div>
              </div>
              <div>
                <div className="font-bold text-zinc-900">Teslim Alan Personel</div>
                <div className="text-zinc-500 mt-0.5">{assignment.employee_name}</div>
                {assignment.signature_data ? (
                  <div className="mt-2 flex flex-col items-center">
                    <img
                      src={assignment.signature_data}
                      alt="Dijital İmza"
                      className="h-12 max-w-[160px] object-contain"
                    />
                    <div className="border-b border-zinc-400 w-40 mt-1" />
                    <div className="text-[10px] text-emerald-700 font-semibold mt-1">
                      Dijital İmzalı · {assignment.confirmed_at || assignment.assigned_date}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="border-b border-zinc-400 mt-10 mx-6" />
                    <div className="text-[10px] text-zinc-400 mt-1">İmza / Tarih</div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 no-print">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
            >
              Kapat
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-zinc-900 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Yazdır / PDF Olarak Kaydet
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
