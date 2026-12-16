import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, PenTool } from 'lucide-react';
import type { Assignment } from '../types';
import { Modal } from './Modal';

export function SignatureConfirmModal({
  assignment,
  onClose,
  onConfirm
}: {
  assignment: Assignment | null;
  onClose: () => void;
  onConfirm: (id: number, signatureData: string) => Promise<void>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHasStroke(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#0F172A';
  }, [assignment]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
    setHasStroke(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    setDrawing(false);
    canvasRef.current?.releasePointerCapture(e.pointerId);
  }

  function clearPad() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  }

  async function submit(withSignature: boolean) {
    if (!assignment) return;
    setSaving(true);
    try {
      const dataUrl =
        withSignature && hasStroke && canvasRef.current
          ? canvasRef.current.toDataURL('image/png')
          : '';
      await onConfirm(assignment.id, dataUrl);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={!!assignment}
      onClose={onClose}
      title="Dijital İmzalı Zimmet Teslim Onayı"
      size="md"
    >
      {assignment && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/10 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-[#059669] dark:text-[#34D399]">
                {assignment.asset_code}
              </span>
              <span className="text-zinc-500">{assignment.assigned_date}</span>
            </div>
            <div className="font-semibold text-zinc-950 dark:text-white">
              {assignment.asset_name}
            </div>
            <div className="text-zinc-500 dark:text-zinc-400">
              Teslim Alan: <strong className="text-zinc-800 dark:text-zinc-200">{assignment.employee_name}</strong> ({assignment.employee_department})
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-[#059669]" />
                Teslim Alan Personel İmzası
              </span>
              <button
                type="button"
                onClick={clearPad}
                className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Eraser className="w-3 h-3" />
                Temizle
              </button>
            </div>
            <div className="rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-white overflow-hidden">
              <canvas
                ref={canvasRef}
                width={520}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-40 touch-none cursor-crosshair block"
              />
            </div>
            <p className="text-[11px] text-zinc-500">
              Fare veya dokunmatik ekranla yukarıdaki alana imza atın. İmza PDF Zimmet Tutanağına otomatik eklenecektir.
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="button"
              disabled={saving || !hasStroke}
              onClick={() => submit(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {saving ? 'Kaydediliyor...' : 'İmzala ve Onayla'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
