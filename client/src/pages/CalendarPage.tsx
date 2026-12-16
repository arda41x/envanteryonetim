import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  ShieldAlert,
  UserCheck,
  Wrench
} from 'lucide-react';
import type { Asset, Assignment, MaintenanceRecord, SoftwareLicense } from '../types';

type EventKind = 'warranty' | 'license' | 'maintenance' | 'assignment';

interface CalendarEvent {
  id: string;
  date: string;
  kind: EventKind;
  title: string;
  subtitle: string;
  assetId?: number;
  targetTab: string;
}

const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık'
];

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const KIND_META: Record<
  EventKind,
  { label: string; pill: string; icon: typeof ShieldAlert }
> = {
  warranty: {
    label: 'Garanti',
    pill: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    icon: ShieldAlert
  },
  license: {
    label: 'Lisans',
    pill: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    icon: KeyRound
  },
  maintenance: {
    label: 'Bakım',
    pill: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30',
    icon: Wrench
  },
  assignment: {
    label: 'Zimmet',
    pill: 'bg-[#059669]/15 text-[#059669] dark:text-[#34D399] border-[#059669]/30',
    icon: UserCheck
  }
};

export function CalendarPage({
  assets,
  licenses,
  maintenance,
  assignments,
  selectedBranch,
  onOpenAsset,
  onNavigate
}: {
  assets: Asset[];
  licenses: SoftwareLicense[];
  maintenance: MaintenanceRecord[];
  assignments: Assignment[];
  selectedBranch: string;
  onOpenAsset: (id: number) => void;
  onNavigate: (tab: string) => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [filterKind, setFilterKind] = useState<EventKind | 'all'>('all');

  const events = useMemo(() => {
    const list: CalendarEvent[] = [];
    const scopedAssets =
      selectedBranch === 'all' ? assets : assets.filter((a) => a.branch === selectedBranch);

    for (const a of scopedAssets) {
      if (a.warranty_end && /^\d{4}-\d{2}-\d{2}/.test(a.warranty_end)) {
        list.push({
          id: `war-${a.id}`,
          date: a.warranty_end.slice(0, 10),
          kind: 'warranty',
          title: `${a.code} Garanti Bitişi`,
          subtitle: a.name,
          assetId: a.id,
          targetTab: 'assets'
        });
      }
    }

    for (const l of licenses) {
      if (l.renewal_date && /^\d{4}-\d{2}-\d{2}/.test(l.renewal_date)) {
        list.push({
          id: `lic-${l.id}`,
          date: l.renewal_date.slice(0, 10),
          kind: 'license',
          title: `${l.name} Yenileme`,
          subtitle: `${l.vendor} · ${l.seats_total} koltuk`,
          targetTab: 'licenses'
        });
      }
    }

    for (const m of maintenance) {
      if (m.opened_date && /^\d{4}-\d{2}-\d{2}/.test(m.opened_date)) {
        list.push({
          id: `mnt-${m.id}`,
          date: m.opened_date.slice(0, 10),
          kind: 'maintenance',
          title: `${m.asset_code} Servis`,
          subtitle: m.issue,
          assetId: m.asset_id,
          targetTab: 'maintenance'
        });
      }
    }

    for (const z of assignments) {
      if (z.assigned_date && /^\d{4}-\d{2}-\d{2}/.test(z.assigned_date)) {
        list.push({
          id: `asg-${z.id}`,
          date: z.assigned_date.slice(0, 10),
          kind: 'assignment',
          title: `${z.asset_code} Zimmet`,
          subtitle: z.employee_name,
          assetId: z.asset_id,
          targetTab: 'assignments'
        });
      }
    }

    return filterKind === 'all' ? list : list.filter((ev) => ev.kind === filterKind);
  }, [assets, licenses, maintenance, assignments, selectedBranch, filterKind]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const arr = map.get(ev.date) || [];
      arr.push(ev);
      map.set(ev.date, arr);
    }
    return map;
  }, [events]);

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthEvents = events
    .filter((e) => e.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  }

  function goToday() {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth());
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#059669] dark:text-[#34D399]" />
            Operasyon & Yenileme Takvimi
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Garanti bitişleri, yazılım lisans yenilemeleri, servis kayıtları ve zimmet hareketleri tek takvimde.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] p-0.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-200 cursor-pointer"
              aria-label="Önceki Ay"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-zinc-950 dark:text-white min-w-[120px] text-center">
              {MONTH_NAMES[month]} {year}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-200 cursor-pointer"
              aria-label="Sonraki Ay"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-white/10 cursor-pointer"
          >
            Bugün
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: 'Tümü' },
            { id: 'warranty', label: 'Garanti Bitişi' },
            { id: 'license', label: 'Lisans Yenileme' },
            { id: 'maintenance', label: 'Bakım & Servis' },
            { id: 'assignment', label: 'Zimmet Hareketi' }
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterKind(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              filterKind === f.id
                ? 'bg-[#059669] text-white border-[#059669]'
                : 'bg-white dark:bg-[#161C24] text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-white/10 hover:border-[#059669]/50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Calendar Grid + Month List */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 items-start">
        <div className="xl:col-span-3 bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03]">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-zinc-500"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {Array.from({ length: totalCells }).map((_, idx) => {
              const dayNum = idx - startOffset + 1;
              const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
              const dateKey = inMonth
                ? `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                : '';
              const dayEvents = inMonth ? eventsByDate.get(dateKey) || [] : [];
              const isToday = dateKey === todayStr;

              return (
                <div
                  key={idx}
                  className={`min-h-[92px] p-1.5 flex flex-col gap-1 ${
                    inMonth ? 'bg-white dark:bg-[#161C24]' : 'bg-zinc-50/60 dark:bg-black/20'
                  }`}
                >
                  {inMonth && (
                    <>
                      <div className="flex items-center justify-between px-1">
                        <span
                          className={`text-[11px] font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                            isToday
                              ? 'bg-[#059669] text-white'
                              : 'text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {dayNum}
                        </span>
                        {dayEvents.length > 0 && (
                          <span className="text-[10px] font-mono text-zinc-400">
                            {dayEvents.length}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() =>
                              ev.assetId ? onOpenAsset(ev.assetId) : onNavigate(ev.targetTab)
                            }
                            title={`${ev.title} — ${ev.subtitle}`}
                            className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-semibold border truncate cursor-pointer ${KIND_META[ev.kind].pill}`}
                          >
                            {ev.title}
                          </button>
                        ))}
                        {dayEvents.length > 2 && (
                          <div className="text-[10px] text-zinc-400 px-1">
                            +{dayEvents.length - 2} daha
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Month Event List */}
        <div className="bg-white dark:bg-[#161C24] rounded-2xl border border-zinc-200 dark:border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {MONTH_NAMES[month]} Etkinlikleri
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#059669]/15 text-[#059669] dark:text-[#34D399] font-bold">
              {monthEvents.length}
            </span>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {monthEvents.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Bu ay için kayıtlı etkinlik yok.
              </div>
            ) : (
              monthEvents.map((ev) => {
                const Icon = KIND_META[ev.kind].icon;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() =>
                      ev.assetId ? onOpenAsset(ev.assetId) : onNavigate(ev.targetTab)
                    }
                    className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] border border-zinc-200/80 dark:border-white/10 space-y-1 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${KIND_META[ev.kind].pill}`}
                      >
                        <Icon className="w-3 h-3" />
                        {KIND_META[ev.kind].label}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">{ev.date}</span>
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {ev.title}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {ev.subtitle}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
