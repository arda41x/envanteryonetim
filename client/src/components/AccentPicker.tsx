import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { ACCENT_THEMES, applyAccentTheme, getSavedAccent, type AccentId } from '../accentTheme';

export function useAccentTheme() {
  const [accent, setAccent] = useState<AccentId>(() => getSavedAccent());

  useEffect(() => {
    const handler = (e: Event) => {
      const next = (e as CustomEvent<AccentId>).detail;
      if (next) setAccent(next);
    };
    window.addEventListener('vp-accent-change', handler);
    return () => window.removeEventListener('vp-accent-change', handler);
  }, []);

  return {
    accent,
    selectAccent: (id: AccentId) => {
      setAccent(id);
      applyAccentTheme(id);
    },
    current: ACCENT_THEMES.find((t) => t.id === accent) || ACCENT_THEMES[0],
  };
}

export function AccentPicker({ compact = false }: { compact?: boolean }) {
  const { accent, selectAccent, current } = useAccentTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={`Tema Rengi: ${current.name}`}
        aria-label="Tema Rengi Seç"
        className={`rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.12] text-zinc-700 dark:text-zinc-200 transition cursor-pointer inline-flex items-center gap-1.5 ${
          compact ? 'p-2' : 'px-2.5 py-2 text-xs font-semibold'
        }`}
      >
        <span
          className="w-3.5 h-3.5 rounded-full border border-white/60 shadow-xs shrink-0"
          style={{ backgroundColor: current.primary }}
        />
        {!compact && <Palette className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-white dark:bg-[#161C24] border border-zinc-200 dark:border-white/15 shadow-2xl p-2 z-50 space-y-1">
          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Ana Renk Seçimi
          </div>
          {ACCENT_THEMES.map((t) => {
            const active = accent === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  selectAccent(t.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-zinc-100 dark:bg-white/[0.08] text-zinc-950 dark:text-white font-semibold'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.05]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 dark:border-white/20 shrink-0"
                    style={{ backgroundColor: t.primary }}
                  />
                  <span>{t.name}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 text-zinc-900 dark:text-white shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
