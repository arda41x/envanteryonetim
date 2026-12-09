import { useEffect, useRef, useState } from 'react';
import { Camera, QrCode, Search } from 'lucide-react';
import { api } from '../api';
import { Modal } from './Modal';
import { useToast } from './Toast';

export function QrScannerModal({
  open,
  onClose,
  onFoundAsset
}: {
  open: boolean;
  onClose: () => void;
  onFoundAsset: (assetId: number) => void;
}) {
  const { notify } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  useEffect(() => {
    if (!open) {
      setCameraActive(false);
      setCameraError('');
      return;
    }

    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Bu tarayıcıda kamera erişimi desteklenmiyor. Aşağıdan kod girebilirsiniz.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
        }

        const BD = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
        if (BD && videoRef.current) {
          const detector = new BD({ formats: ['qr_code', 'code_128', 'ean_13'] });
          const tick = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                await handleLookup(codes[0].rawValue);
                return;
              }
            } catch {
              // ignore frame errors
            }
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
      } catch {
        setCameraError('Kamera izni verilmedi veya cihazda kamera bulunamadı. Kod/Seri No ile anında taratabilirsiniz.');
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  async function handleLookup(raw: string) {
    let code = raw.trim();
    if (!code) return;
    try {
      const parsed = JSON.parse(code);
      if (parsed?.code) code = String(parsed.code);
    } catch {
      if (code.includes('/varlik/')) {
        code = decodeURIComponent(code.split('/varlik/').pop()?.split(/[?#]/)[0] || code);
      }
    }
    setLookingUp(true);
    try {
      const found = await api.lookupAssetByCode(code);
      notify('success', 'QR / Kod doğrulandı', `${found.code} — ${found.name}`);
      onClose();
      onFoundAsset(found.id);
    } catch (err) {
      notify('error', 'Eşleşen demirbaş yok', err instanceof Error ? err.message : undefined);
    } finally {
      setLookingUp(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kamera ile QR / Barkod Tarama"
      subtitle="Demirbaş etiketini kameraya gösterin veya kod/seri numarasını okutun"
      size="md"
    >
      <div className="space-y-4">
        <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 h-56 flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
          />
          {cameraActive ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-40 h-40 rounded-2xl border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <Camera className="w-8 h-8 text-zinc-500 mb-2" />
              <p className="text-xs text-zinc-400 max-w-xs">
                {cameraError || 'Kamera başlatılıyor...'}
              </p>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLookup(manualCode);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <QrCode className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Demirbaş kodu veya seri no girin (örn: DMB-2026-001)"
              className="w-full pl-9 pr-3 py-2.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0F1419]"
            />
          </div>
          <button
            disabled={lookingUp}
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Bul
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
          <span>Hızlı test taraması:</span>
          {['DMB-2026-001', 'DMB-2026-005', 'DMB-2026-011'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleLookup(c)}
              className="px-2 py-0.5 rounded-md font-mono font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-blue-500 cursor-pointer"
            >
              {c}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
