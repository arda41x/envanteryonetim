import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { api } from '../api';
import { Modal } from './Modal';
import { useToast } from './Toast';

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseCsv(text: string): Array<Record<string, string>> {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const headers = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase().trim());

  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    rows.push(obj);
  }
  return rows;
}

export function CsvImportModal({
  open,
  onClose,
  onImported
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);

  function handleFile(file: File) {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result || ''));
      setRows(parsed);
      if (parsed.length === 0) {
        notify('error', 'Geçerli satır bulunamadı', 'Şablon başlıklarına uygun bir CSV seçin.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setImporting(true);
    try {
      const res = await api.importAssets(rows);
      notify(
        'success',
        `${res.imported} demirbaş içeri aktarıldı`,
        res.skipped > 0 ? `${res.skipped} satır atlandı (mükerrer/eksik).` : 'Tüm satırlar başarıyla eklendi.'
      );
      setRows([]);
      setFileName('');
      onClose();
      await onImported();
    } catch (err) {
      notify('error', 'Aktarım başarısız', err instanceof Error ? err.message : undefined);
    } finally {
      setImporting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Toplu Excel / CSV Demirbaş İçe Aktar"
      subtitle="Hazır şablonu indirip doldurun veya mevcut CSV dosyanızı sürükleyip bırakın"
      size="lg"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs">
          <div className="flex items-center gap-2.5 text-blue-400">
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Örnek kolon yapısını görmek için hazır şablonu indirebilirsiniz.</span>
          </div>
          <a
            href="/api/export/assets-template.csv"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-500 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Şablon İndir
          </a>
        </div>

        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-blue-500 bg-zinc-50 dark:bg-white/[0.02] cursor-pointer transition text-center"
        >
          <Upload className="w-7 h-7 text-blue-500 mb-2" />
          <div className="text-sm font-bold text-zinc-900 dark:text-white">
            {fileName ? fileName : 'CSV dosyasını buraya sürükleyin veya tıklayıp seçin'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Desteklenen kolonlar: name, brand, serial_number, category, purchase_price, branch, location
          </div>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>

        {rows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-500 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {rows.length} satır önizlemeye hazır
              </span>
              <button
                onClick={() => {
                  setRows([]);
                  setFileName('');
                }}
                className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Temizle
              </button>
            </div>
            <div className="max-h-48 overflow-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-[11px] text-left">
                <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500">
                  <tr>
                    <th className="px-3 py-2">Ürün Adı</th>
                    <th className="px-3 py-2">Marka</th>
                    <th className="px-3 py-2">Seri No</th>
                    <th className="px-3 py-2">Şube</th>
                    <th className="px-3 py-2 text-right">Fiyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {rows.slice(0, 10).map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-medium">{r.name || '-'}</td>
                      <td className="px-3 py-1.5">{r.brand || '-'}</td>
                      <td className="px-3 py-1.5 font-mono">{r.serial_number || '-'}</td>
                      <td className="px-3 py-1.5">{r.branch || 'İstanbul Merkez'}</td>
                      <td className="px-3 py-1.5 text-right">{r.purchase_price || '0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Kapat
          </button>
          <button
            disabled={rows.length === 0 || importing}
            onClick={handleImport}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 cursor-pointer"
          >
            {importing ? 'Aktarılıyor...' : `${rows.length} Kaydı İçe Aktar`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
