import { useEffect, useRef, useState } from 'react';

type CursorMode = 'walker' | 'tentacle' | 'off';

export function SpiderCursorCanvas({ containerRef }: { containerRef: React.RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<CursorMode>('walker');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '1') setMode('walker');
      else if (e.key === '2') setMode('tentacle');
      else if (e.key === '0') setMode('off');
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (mode === 'off') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rect0 = container.getBoundingClientRect();
    const pointer = { x: rect0.width * 0.45, y: rect0.height * 0.5, active: false };
    const body = { x: pointer.x, y: pointer.y, angle: 0 };
    const ripples: Array<{ x: number; y: number; r: number; alpha: number }> = [];

    // 8 articulated legs for Walker mode
    const legs = Array.from({ length: 8 }, (_, i) => {
      const side = i < 4 ? -1 : 1;
      const idx = i % 4;
      const baseAngle = side * (0.45 + idx * 0.48);
      return {
        baseAngle,
        reach: 42 + (idx === 1 || idx === 2 ? 10 : 0),
        footX: body.x + Math.cos(baseAngle) * 44,
        footY: body.y + Math.sin(baseAngle) * 44,
        targetX: body.x + Math.cos(baseAngle) * 44,
        targetY: body.y + Math.sin(baseAngle) * 44,
        stepProgress: 1,
      };
    });

    // 8 beaded tentacles for Tentacle mode
    const tentacles = Array.from({ length: 8 }, (_, i) => {
      const ang = (i / 8) * Math.PI * 2;
      return {
        angle: ang,
        nodes: Array.from({ length: 7 }, (__, j) => ({
          x: body.x + Math.cos(ang) * j * 10,
          y: body.y + Math.sin(ang) * j * 10,
        })),
      };
    });

    const onMove = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const onClick = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, r: 4, alpha: 0.75 });
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mousedown', onClick);

    const getAccentColor = () => {
      const cs = getComputedStyle(document.documentElement);
      return {
        primary: cs.getPropertyValue('--vp-accent').trim() || '#059669',
        light: cs.getPropertyValue('--vp-accent-light').trim() || '#34D399',
      };
    };

    const tick = (time: number) => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.clearRect(0, 0, w, h);

      if (!pointer.active) {
        // Gentle idle figure-8 patrol when mouse is outside
        pointer.x = w * 0.35 + Math.cos(time * 0.0007) * 90;
        pointer.y = h * 0.48 + Math.sin(time * 0.0011) * 45;
      }

      const dx = pointer.x - body.x;
      const dy = pointer.y - body.y;
      body.x += dx * 0.09;
      body.y += dy * 0.09;
      if (Math.hypot(dx, dy) > 1.2) {
        const targetAng = Math.atan2(dy, dx);
        let diff = targetAng - body.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        body.angle += diff * 0.14;
      }

      const colors = getAccentColor();

      // Draw click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 2.2;
        rp.alpha *= 0.94;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = mode === 'walker' ? colors.light : '#D946EF';
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (rp.alpha < 0.03) ripples.splice(i, 1);
      }

      if (mode === 'walker') {
        // Walker: 8 articulated legs + glowing core
        legs.forEach((leg, i) => {
          const idealAngle = body.angle + leg.baseAngle;
          const idealX = body.x + Math.cos(idealAngle) * leg.reach;
          const idealY = body.y + Math.sin(idealAngle) * leg.reach;
          const dist = Math.hypot(idealX - leg.footX, idealY - leg.footY);
          if (dist > 28 && leg.stepProgress >= 1) {
            leg.targetX = idealX + dx * 0.12;
            leg.targetY = idealY + dy * 0.12;
            leg.stepProgress = 0;
          }
          if (leg.stepProgress < 1) {
            leg.stepProgress = Math.min(1, leg.stepProgress + 0.18);
            leg.footX += (leg.targetX - leg.footX) * 0.38;
            leg.footY += (leg.targetY - leg.footY) * 0.38;
          }

          const midX = (body.x + leg.footX) / 2 + Math.cos(idealAngle) * 8;
          const midY = (body.y + leg.footY) / 2 + Math.sin(idealAngle) * 8 - (1 - leg.stepProgress) * 10;

          ctx.beginPath();
          ctx.moveTo(body.x, body.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(leg.footX, leg.footY);
          ctx.strokeStyle = colors.primary;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.globalAlpha = 0.85;
          ctx.fillStyle = colors.light;
          ctx.beginPath();
          ctx.arc(midX, midY, 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(leg.footX, leg.footY, i % 2 === 0 ? 2.4 : 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });

        // Body core
        ctx.save();
        ctx.translate(body.x, body.y);
        ctx.rotate(body.angle);
        ctx.strokeStyle = colors.light;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-7, -5, 14, 10);
        ctx.fillStyle = colors.primary;
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Tentacle: 8 curved magenta-violet beaded tentacles
        tentacles.forEach((ten, tIdx) => {
          const baseAng = ten.angle + Math.sin(time * 0.002 + tIdx) * 0.25;
          ten.nodes[0].x = body.x;
          ten.nodes[0].y = body.y;
          for (let j = 1; j < ten.nodes.length; j++) {
            const prev = ten.nodes[j - 1];
            const cur = ten.nodes[j];
            const targetX = prev.x + Math.cos(baseAng + j * 0.14) * 11;
            const targetY = prev.y + Math.sin(baseAng + j * 0.14) * 11;
            cur.x += (targetX - cur.x) * 0.34;
            cur.y += (targetY - cur.y) * 0.34;
          }

          ctx.beginPath();
          ctx.moveTo(ten.nodes[0].x, ten.nodes[0].y);
          for (let j = 1; j < ten.nodes.length; j++) {
            ctx.lineTo(ten.nodes[j].x, ten.nodes[j].y);
          }
          ctx.strokeStyle = '#D946EF';
          ctx.globalAlpha = 0.52;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ten.nodes.forEach((n, j) => {
            if (j === 0) return;
            ctx.globalAlpha = 0.85 - j * 0.08;
            ctx.fillStyle = j % 2 === 0 ? '#E879F9' : colors.light;
            ctx.beginPath();
            ctx.arc(n.x, n.y, Math.max(1.2, 3.2 - j * 0.3), 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
        });

        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = colors.light;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(body.x, body.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onClick);
    };
  }, [mode, containerRef]);

  return (
    <>
      {mode !== 'off' && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
        />
      )}

      {/* Bottom-centered Spider Cursor Mode Switcher Pill */}
      <div className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/90 dark:bg-[#0F1419]/90 backdrop-blur-md border border-zinc-200 dark:border-white/15 shadow-lg absolute bottom-3 right-4 z-20 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setMode('walker')}
          className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 transition cursor-pointer ${
            mode === 'walker'
              ? 'bg-[#059669] text-white'
              : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10'
          }`}
        >
          <span>Örümcek</span>
          <kbd className="text-[9px] opacity-75 font-mono">1</kbd>
        </button>
        <button
          type="button"
          onClick={() => setMode('tentacle')}
          className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 transition cursor-pointer ${
            mode === 'tentacle'
              ? 'bg-fuchsia-600 text-white'
              : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10'
          }`}
        >
          <span>Dokunaç</span>
          <kbd className="text-[9px] opacity-75 font-mono">2</kbd>
        </button>
        <button
          type="button"
          onClick={() => setMode('off')}
          className={`px-2 py-1 rounded-full transition cursor-pointer ${
            mode === 'off'
              ? 'bg-zinc-800 text-white'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10'
          }`}
        >
          Kapalı
        </button>
      </div>
    </>
  );
}
