import { Printer } from 'lucide-react';
import type { Assignment } from '../types';
import { formatTRY } from '../api';
import { Modal } from './Modal';

export function ZimmetTutanagiModal({
  assignment,
  onClose
}: {
  assignment: Assignment | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={!!assignment}
      onClose={onClose}
      title="Zimmet Teslim Tutanağı"
      subtitle="Resmi demirbaş teslim ve sorumluluk belgesi"
      size="lg"
    >
      {assignment && (
        <div className="space-y-5">
          <div className="printable-area border border-slate-300 rounded-xl p-6 bg-white text-slate-900 space-y-5">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight">DEMİRBAŞ ZİMMET TUTANAĞI</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Envanter ve Varlık Yönetimi Birimi
                </p>
              </div>
              <div className="text-right text-xs">
                <div className="font-mono font-bold text-slate-800">
                  BELGE NO: ZMT-{String(assignment.id).padStart(4, '0')}
                </div>
                <div className="text-slate-500 mt-0.5">
                  Teslim Tarihi: {assignment.assigned_date}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Teslim Alan Personel
                </div>
                <div className="font-semibold text-slate-900">{assignment.employee_name}</div>
                <div className="text-xs text-slate-600">
                  {assignment.employee_department} — {assignment.employee_title}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{assignment.employee_email}</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Zimmet Durumu
                </div>
                <div className="font-semibold text-slate-900">
                  {assignment.status === 'active' ? 'Aktif Zimmet' : 'İade Alındı'}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Teslim Durumu: {assignment.condition_on_assign}
                </div>
                {assignment.returned_date && (
                  <div className="text-xs text-emerald-700 mt-0.5">
                    İade Tarihi: {assignment.returned_date}
                  </div>
                )}
              </div>
            </div>

            <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-left text-xs text-slate-600">
                <tr>
                  <th className="px-3 py-2 border-b">Demirbaş Kodu</th>
                  <th className="px-3 py-2 border-b">Ürün / Marka / Model</th>
                  <th className="px-3 py-2 border-b">Seri No</th>
                  <th className="px-3 py-2 border-b text-right">Değer</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-2.5 font-mono font-semibold">{assignment.asset_code}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{assignment.asset_name}</div>
                    <div className="text-xs text-slate-500">
                      {assignment.asset_brand} {assignment.asset_model}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs">{assignment.asset_serial}</td>
                  <td className="px-3 py-2.5 text-right font-medium">
                    {formatTRY(assignment.asset_price)}
                  </td>
                </tr>
              </tbody>
            </table>

            {assignment.notes && (
              <div className="text-xs bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-slate-700">
                <span className="font-semibold">Notlar:</span> {assignment.notes}
              </div>
            )}

            <p className="text-xs text-slate-600 leading-relaxed">
              Yukarıda marka, model ve seri numarası belirtilen demirbaşı çalışır, eksiksiz ve
              sağlam olarak teslim aldım. İş görevim süresince özenle kullanacağımı, işten
              ayrılmam veya görev değişikliği halinde eksiksiz olarak iade edeceğimi kabul ve
              taahhüt ederim.
            </p>

            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs">
              <div>
                <div className="font-semibold text-slate-800">Teslim Eden (Yetkili)</div>
                <div className="text-slate-500 mt-1">Bilgi İşlem / İdari İşler</div>
                <div className="border-b border-slate-400 mt-10 mx-6" />
                <div className="text-[11px] text-slate-400 mt-1">İmza / Tarih</div>
              </div>
              <div>
                <div className="font-semibold text-slate-800">Teslim Alan Personel</div>
                <div className="text-slate-500 mt-1">{assignment.employee_name}</div>
                <div className="border-b border-slate-400 mt-10 mx-6" />
                <div className="text-[11px] text-slate-400 mt-1">İmza / Tarih</div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 no-print">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
            >
              Kapat
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Tutanağı Yazdır / PDF
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
