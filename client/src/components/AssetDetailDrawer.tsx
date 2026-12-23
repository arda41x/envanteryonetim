import { useEffect, useState } from 'react';
import { formatMoneyInput, parseMoneyInput } from '../utils/formatInputs';
import QRCode from 'qrcode';
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  Edit3,
  ExternalLink,
  FileText,
  History,
  MapPin,
  Paperclip,
  Printer,
  QrCode,
  Receipt,
  Save,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  Wrench,
  X
} from 'lucide-react';
import type { AssetDetail, CompanySettings } from '../types';
import { api, formatTRY, getOrgLists } from '../api';
import { AssetStatusBadge } from './Badge';
import { useToast } from './Toast';

export function AssetDetailDrawer({
  assetId,
  settings,
  isAdmin = true,
  onClose,
  onUpdated
}: {
  assetId: number | null;
  settings: CompanySettings | null;
  isAdmin?: boolean;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [detail, setDetail] = useState<AssetDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'overview' | 'history' | 'qr'>('overview');
  const [qrUrl, setQrUrl] = useState('');
  const [editing, setEditing] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({ branch: '', location: '', note: '' });
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    location: '',
    branch: '',
    status: 'available' as AssetDetail['status'],
    supplier: '',
    invoice_no: '',
    warranty_end: '',
    purchase_price: '',
    useful_life_years: '4',
    tag_code: '',
    sim_or_plate: '',
    notes: ''
  });

  useEffect(() => {
    if (!assetId) {
      setDetail(null);
      setEditing(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setTab('overview');
    setEditing(false);
    setTransferOpen(false);

    api
      .getAssetDetail(assetId)
      .then((res) => {
        if (cancelled) return;
        setDetail(res);
        setEditForm({
          name: res.name,
          location: res.location,
          branch: res.branch,
          status: res.status,
          supplier: res.supplier || '',
          invoice_no: res.invoice_no || '',
          warranty_end: res.warranty_end || '',
          purchase_price: formatMoneyInput(res.purchase_price || 0),
          useful_life_years: String(res.useful_life_years || 4),
          tag_code: res.tag_code || '',
          sim_or_plate: res.sim_or_plate || '',
          notes: res.notes || ''
        });
        setTransferForm({
          branch: res.branch,
          location: res.location,
          note: ''
        });
        const qrPayload = `${window.location.origin}/varlik/${encodeURIComponent(res.code)}`;
        QRCode.toDataURL(qrPayload, { width: 220, margin: 1 }).then((url) => {
          if (!cancelled) setQrUrl(url);
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assetId]);

  if (!assetId) return null;

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      await api.updateAsset(detail.id, {
        ...editForm,
        purchase_price: parseMoneyInput(editForm.purchase_price),
        useful_life_years: Number(editForm.useful_life_years) || 4
      });
      const fresh = await api.getAssetDetail(detail.id);
      setDetail(fresh);
      setEditing(false);
      notify('success', 'Demirbaş güncellendi', `${detail.code} kartı kaydedildi.`);
      await onUpdated();
    } catch (err) {
      notify('error', 'Güncelleme hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleTransferSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      await api.transferAsset(detail.id, transferForm);
      const fresh = await api.getAssetDetail(detail.id);
      setDetail(fresh);
      setTransferOpen(false);
      notify(
        'success',
        'Şube / Konum transferi yapıldı',
        `${detail.code} → ${transferForm.branch} (${transferForm.location})`
      );
      await onUpdated();
    } catch (err) {
      notify('error', 'Transfer hatası', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  const dep = detail?.depreciation;
  const warrantyDays = dep?.warrantyDaysLeft ?? null;

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-zinc-950/50 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0F1419] border-l border-zinc-200 dark:border-zinc-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4 no-print">
          <div className="min-w-0">
            {detail ? (
              <>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900">
                    {detail.code}
                  </span>
                  <AssetStatusBadge status={detail.status} />
                  <span className="text-[11px] text-zinc-400 font-mono">
                    SN: {detail.serial_number}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 mt-1.5 truncate">
                  {detail.name}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {detail.brand} {detail.model} · {detail.category}
                </p>
              </>
            ) : (
              <div className="h-12 w-60 bg-zinc-100 dark:bg-zinc-800 rounded-lg animate-pulse" />
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {detail && isAdmin && !editing && (
              <>
                <button
                  onClick={() => {
                    setTab('overview');
                    setTransferForm({ branch: detail.branch, location: detail.location, note: '' });
                    setTransferOpen((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 border border-blue-200/80 dark:border-blue-900 transition cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Transfer Et
                </button>
                <button
                  onClick={() => {
                    setTab('overview');
                    setTransferOpen(false);
                    setEditing(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Düzenle
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="px-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-5 no-print">
          {(
            [
              ['overview', 'Finans & Özellikler', FileText],
              ['history', 'Zimmet & Bakım Geçmişi', History],
              ['qr', 'QR Varlık Etiketi', QrCode]
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`py-3 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                tab === id
                  ? 'border-blue-600 text-[#059669] dark:text-[#34D399]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading || !detail ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-28 bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
              <div className="h-44 bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
            </div>
          ) : tab === 'overview' ? (
            editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Demirbaş Adı
                    </label>
                    <input
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Şube
                    </label>
                    <select
                      value={editForm.branch}
                      onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    >
                      {Array.from(
                        new Set([...getOrgLists(settings).branches, editForm.branch].filter(Boolean))
                      ).map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Konum / Oda
                    </label>
                    <input
                      required
                      value={editForm.location}
                      onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Tedarikçi
                    </label>
                    <input
                      value={editForm.supplier}
                      onChange={(e) => setEditForm({ ...editForm, supplier: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Fatura No
                    </label>
                    <input
                      value={editForm.invoice_no}
                      onChange={(e) => setEditForm({ ...editForm, invoice_no: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Alım Tutarı (₺)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={editForm.purchase_price}
                      onChange={(e) => setEditForm({ ...editForm, purchase_price: formatMoneyInput(e.target.value) })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Faydalı Ömür (Yıl)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={editForm.useful_life_years}
                      onChange={(e) =>
                        setEditForm({ ...editForm, useful_life_years: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Varlık Yaşam Döngüsü Durumu
                    </label>
                    <select
                      value={editForm.status}
                      onChange={(e) =>
                        setEditForm({ ...editForm, status: e.target.value as AssetDetail['status'] })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    >
                      <option value="available">Depoda (Müsait)</option>
                      <option value="assigned">Zimmetli (Kullanımda)</option>
                      <option value="maintenance">Serviste / Bakımda</option>
                      <option value="lost">Kayıp / Çalıntı</option>
                      <option value="retired">Hurda / Kullanım Dışı</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Garanti Bitiş Tarihi
                    </label>
                    <input
                      type="date"
                      value={editForm.warranty_end}
                      onChange={(e) => setEditForm({ ...editForm, warranty_end: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Barkod / NFC / RFID Kodu
                    </label>
                    <input
                      value={editForm.tag_code}
                      onChange={(e) => setEditForm({ ...editForm, tag_code: e.target.value })}
                      placeholder="Örn: NFC-88412"
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      SIM Hat / IMEI / Plaka
                    </label>
                    <input
                      value={editForm.sim_or_plate}
                      onChange={(e) => setEditForm({ ...editForm, sim_or_plate: e.target.value })}
                      placeholder="Örn: 0532 xxx xx xx / 34 ABC 12"
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Notlar
                    </label>
                    <textarea
                      rows={3}
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    disabled={saving}
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                {transferOpen && (
                  <form
                    onSubmit={handleTransferSubmit}
                    className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        Şube / Lokasyon Transferi
                      </div>
                      <button
                        type="button"
                        onClick={() => setTransferOpen(false)}
                        className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                      >
                        Kapat
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                          Hedef Şube
                        </label>
                        <select
                          value={transferForm.branch}
                          onChange={(e) =>
                            setTransferForm({ ...transferForm, branch: e.target.value })
                          }
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          {Array.from(
                            new Set([...getOrgLists(settings).branches, transferForm.branch].filter(Boolean))
                          ).map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                          Yeni Konum / Oda / Kat *
                        </label>
                        <input
                          required
                          value={transferForm.location}
                          onChange={(e) =>
                            setTransferForm({ ...transferForm, location: e.target.value })
                          }
                          placeholder="Örn: 2. Kat IT Odası"
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        value={transferForm.note}
                        onChange={(e) => setTransferForm({ ...transferForm, note: e.target.value })}
                        placeholder="Transfer gerekçesi (opsiyonel)"
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      />
                      <button
                        disabled={saving}
                        type="submit"
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] cursor-pointer shrink-0"
                      >
                        {saving ? 'Aktarılıyor...' : 'Transferi Kaydet'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Product Hero Image */}
                <div className="relative h-44 rounded-2xl overflow-hidden bg-[#0B0C10] border border-zinc-200/80 dark:border-zinc-800">
                  <img
                    src={detail.image_url || '/products/laptop.jpg'}
                    alt={detail.name}
                    className="w-full h-full object-cover"
                  />
                  {isAdmin && (
                    <label className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black/90 text-white border border-white/15 backdrop-blur-md text-[11px] font-semibold cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      Fotoğrafı Değiştir
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await new Promise<string>((resolve, reject) => {
                              const r = new FileReader();
                              r.onload = () => resolve(String(r.result));
                              r.onerror = reject;
                              r.readAsDataURL(file);
                            });
                            const up = await api.uploadImage(dataUrl);
                            await api.updateAsset(detail.id, { image_url: up.url });
                            const fresh = await api.getAssetDetail(detail.id);
                            setDetail(fresh);
                            notify('success', 'Ürün fotoğrafı güncellendi');
                            await onUpdated();
                          } catch (err) {
                            notify('error', 'Yükleme hatası', err instanceof Error ? err.message : undefined);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* Financial Valuation Grid (Admin only) */}
                {isAdmin && dep && (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                      <div className="text-[11px] font-medium text-zinc-500">Alım Tutarı</div>
                      <div className="text-base font-bold text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                        {formatTRY(detail.purchase_price)}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{detail.purchase_date}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60">
                      <div className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                        Net Defter Değeri
                      </div>
                      <div className="text-base font-bold text-blue-900 dark:text-blue-200 mt-1 tabular-nums">
                        {formatTRY(dep.bookValue)}
                      </div>
                      <div className="text-[10px] text-blue-600/80 dark:text-blue-400 mt-0.5">
                        %{dep.depreciationPercent} amortisman
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                      <div className="text-[11px] font-medium text-zinc-500">Toplam Maliyet (TCO)</div>
                      <div className="text-base font-bold text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                        {formatTRY(dep.totalCostOfOwnership)}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        Servis: {formatTRY(dep.totalMaintenanceCost)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Depreciation & Warranty Bars */}
                {dep && (
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-4">
                    {isAdmin && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                          Amortisman İlerlemesi ({detail.useful_life_years} Yıl Faydalı Ömür)
                        </span>
                        <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {formatTRY(dep.accumulatedDepreciation)} / {formatTRY(detail.purchase_price)}
                        </span>
                      </div>
                      <div className="h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${dep.depreciationPercent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-zinc-400 mt-1">
                        <span>Yıllık Amortisman: {formatTRY(dep.annualDepreciation)}</span>
                        <span>Kalan Ömür: {dep.remainingMonths} ay</span>
                      </div>
                    </div>
                    )}

                    <div className={isAdmin ? 'pt-3 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between' : 'flex items-center justify-between'}>
                      <div className="flex items-center gap-2">
                        {warrantyDays === null ? (
                          <Calendar className="w-4 h-4 text-zinc-400" />
                        ) : warrantyDays <= 60 ? (
                          <ShieldAlert className="w-4 h-4 text-rose-500" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        )}
                        <div>
                          <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                            Garanti Durumu
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Bitiş: {detail.warranty_end || 'Belirtilmedi'}
                          </div>
                        </div>
                      </div>
                      {warrantyDays !== null && (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums ${
                            warrantyDays < 0
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : warrantyDays <= 90
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {warrantyDays < 0
                            ? `${Math.abs(warrantyDays)} gün önce doldu`
                            : `${warrantyDays} gün kaldı`}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Details list */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                    <div className="text-zinc-400 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" /> Şube
                    </div>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                      {detail.branch}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                    <div className="text-zinc-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Fiziksel Konum
                    </div>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                      {detail.location}
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                      <div className="text-zinc-400 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5" /> Tedarikçi & Fatura
                      </div>
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                        {detail.supplier || '-'}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                        {detail.invoice_no || 'Fatura girilmedi'}
                      </div>
                    </div>
                  )}
                  <div className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                    <div className="text-zinc-400 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" /> Zimmetli Personel
                    </div>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                      {detail.assigned_employee_name || 'Depoda (Zimmetsiz)'}
                    </div>
                    {detail.assigned_employee_department && (
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        {detail.assigned_employee_department}
                      </div>
                    )}
                  </div>
                  {(detail.tag_code || detail.sim_or_plate) && (
                    <>
                      <div className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                        <div className="text-zinc-400">Barkod / NFC / RFID</div>
                        <div className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                          {detail.tag_code || '-'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                        <div className="text-zinc-400">SIM Hat / IMEI / Plaka</div>
                        <div className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                          {detail.sim_or_plate || '-'}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {detail.notes && (
                  <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      Teknik & İdari Notlar
                    </div>
                    {detail.notes}
                  </div>
                )}

                {/* Invoice / Warranty Document Attachment */}
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500 shrink-0">
                      <Paperclip className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Fatura / Garanti Belgesi
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate">
                        {detail.document_url
                          ? detail.document_name || 'Yüklü Belge'
                          : 'Henüz PDF veya fatura görseli eklenmedi'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {detail.document_url && (
                      <a
                        href={detail.document_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Belgeyi Aç
                      </a>
                    )}
                    {isAdmin && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500 text-zinc-700 dark:text-zinc-200 cursor-pointer transition">
                        <Upload className="w-3 h-3 text-blue-500" />
                        {detail.document_url ? 'Değiştir' : 'PDF / Belge Ekle'}
                        <input
                          type="file"
                          accept="application/pdf,image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const dataUrl = await new Promise<string>((resolve, reject) => {
                                const r = new FileReader();
                                r.onload = () => resolve(String(r.result));
                                r.onerror = reject;
                                r.readAsDataURL(file);
                              });
                              const up = await api.uploadDocument(dataUrl, file.name);
                              await api.updateAsset(detail.id, {
                                document_url: up.url,
                                document_name: up.name
                              });
                              const fresh = await api.getAssetDetail(detail.id);
                              setDetail(fresh);
                              notify('success', 'Fatura / belge eklendi', up.name);
                              await onUpdated();
                            } catch (err) {
                              notify('error', 'Belge yüklenemedi', err instanceof Error ? err.message : undefined);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </>
            )
          ) : tab === 'history' ? (
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" /> Zimmet Geçmişi ({detail.assignments.length})
                </h4>
                {detail.assignments.length === 0 ? (
                  <p className="text-xs text-zinc-400">Bu demirbaş için henüz zimmet kaydı yok.</p>
                ) : (
                  <div className="space-y-2.5">
                    {detail.assignments.map((z) => (
                      <div
                        key={z.id}
                        className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">
                            {z.employee_name}{' '}
                            <span className="font-normal text-zinc-500">
                              ({z.employee_department})
                            </span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              z.status === 'active'
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}
                          >
                            {z.status === 'active' ? 'Aktif' : 'İade Edildi'}
                          </span>
                        </div>
                        <div className="text-zinc-500 mt-1">
                          Teslim: {z.assigned_date}
                          {z.returned_date ? ` · İade: ${z.returned_date}` : ''}
                        </div>
                        {z.notes && <div className="text-zinc-400 mt-1">{z.notes}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" /> Bakım & Servis Geçmişi ({detail.maintenance.length})
                </h4>
                {detail.maintenance.length === 0 ? (
                  <p className="text-xs text-zinc-400">Kayıtlı bakım/arıza geçmişi bulunmuyor.</p>
                ) : (
                  <div className="space-y-2.5">
                    {detail.maintenance.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">
                            {m.vendor}
                          </span>
                          {isAdmin && (
                            <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {formatTRY(m.cost)}
                            </span>
                          )}
                        </div>
                        <p className="text-zinc-600 dark:text-zinc-300 mt-1">{m.issue}</p>
                        <div className="text-[11px] text-zinc-400 mt-1">
                          Açılış: {m.opened_date} ·{' '}
                          {m.completed_date ? `Tamamlandı: ${m.completed_date}` : 'Serviste devam ediyor'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="printable-area border-2 border-zinc-900 rounded-2xl p-6 bg-white text-zinc-900 max-w-md mx-auto">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                      {settings?.company_name || 'VarlıkPro Kurumsal A.Ş.'}
                    </div>
                    <div className="text-xl font-extrabold font-mono tracking-tight mt-0.5">
                      {detail.code}
                    </div>
                    <div className="text-xs font-bold mt-2">{detail.name}</div>
                    <div className="text-[11px] text-zinc-600 mt-1">
                      {detail.brand} {detail.model}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-700 mt-1">
                      SN: {detail.serial_number}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-1">
                      {detail.branch} · {detail.location}
                    </div>
                  </div>
                  {qrUrl && (
                    <img
                      src={qrUrl}
                      alt={detail.code}
                      className="w-28 h-28 rounded-lg border border-zinc-200 p-1 shrink-0"
                    />
                  )}
                </div>
                <div className="mt-4 pt-2.5 border-t border-dashed border-zinc-300 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>KURUMSAL DEMİRBAŞ ETİKETİ</span>
                  <span>{detail.purchase_date}</span>
                </div>
              </div>

              <div className="flex justify-center no-print">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-zinc-900 dark:bg-blue-600 hover:bg-zinc-800 dark:hover:bg-blue-700 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  QR Demirbaş Etiketini Yazdır
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
