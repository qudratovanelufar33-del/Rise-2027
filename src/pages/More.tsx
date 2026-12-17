import { BlockImport } from '../components/BlockImport';
import { useEffect, useState } from 'react';
import { BookOpen, Brain, CalendarDays, CalendarRange, CheckCircle2, ChevronRight, Repeat, Settings as SettingsIcon, Smartphone, Target, BarChart3, User, Utensils, type LucideIcon } from 'lucide-react';
import { Bars, Card, EmptyState, IconBadge, Ring, Stats } from '../components/ui';
import { ModulePage } from '../components/ModulePage';
import { useRecords, useSettings } from '../lib/hooks';
import { createRecord, toggleKeyed } from '../lib/db';
import { BLOCK, BOOK, FOCUS, GOAL, MEAL, MOOD, SCREEN, WATER, WEIGHT } from '../lib/modules';
import { MORE_ITEMS, type MoreId, type Route } from '../lib/types';
import { avg, dateKey, durationMin, fmtDuration, lastNDays, num, pad, streak, sum, weekday } from '../lib/utils';
import Settings from './Settings';
import Profile from './Profile';
import { Plan2027 } from './Plan2027';
import { makeT } from '../lib/i18n';

const MORE_ICONS: Record<MoreId, LucideIcon> = {
  profile: User,
  plan: CalendarRange,
  schedule: CalendarDays,
  reading: BookOpen,
  habits: CheckCircle2,
  nutrition: Utensils,
  mind: Brain,
  goals: Target,
  analytics: BarChart3,
  digital: Smartphone,
  settings: SettingsIcon,
};

export function MoreMenu({ go }: { go: (r: Route) => void }) {
  const { settings } = useSettings();
  const t = makeT(settings.language);
  return (
    <div className="grid grid-cols-1 gap-2.5">
      {MORE_ITEMS.map((m) => {
        const Icon = MORE_ICONS[m.id];
        return (
          <button
            key={m.id}
            onClick={() => go(m.id)}
            className="card flex items-center gap-3.5 text-left transition-colors hover:border-accent"
          >
            <IconBadge icon={Icon} size={17} />
            <div className="min-w-0 flex-1">
              <div className="font-medium">{t(`more.${m.id}`)}</div>
              <div className="truncate text-xs text-muted">{t(`more.${m.id}.blurb`)}</div>
            </div>
            <ChevronRight size={18} className="text-muted" />
          </button>
        );
      })}
    </div>
  );
}

export function MoreView({ id }: { id: MoreId }) {
  switch (id) {
    case 'reading':
      return <ModulePage def={BOOK} />;
    case 'habits':
      return <Habits />;
    case 'nutrition':
      return <Nutrition />;
    case 'mind':
      return <ModulePage def={MOOD} />;
    case 'goals':
      return <ModulePage def={GOAL} />;
    case 'analytics':
      return <Analytics />;
    case 'digital':
      return <Digital />;
    case 'settings':
      return <Settings />;
    case 'plan':
      return <Plan2027 />;
    case 'profile':
      return <Profile />;
    case 'schedule':
      return (
        <div className="space-y-4">
          <BlockImport />
          <ModulePage def={BLOCK} />
        </div>
      );
  }
}

function Habits() {
  const rows = useRecords();
  const { settings: s } = useSettings();
  const today = dateKey();
  const recs = rows.filter((r) => r.collection === 'habit');

  if (s.habits.length === 0) {
    return (
      <Card title="Habits" icon={Repeat}>
        <EmptyState icon={Repeat} title="No habits yet" text="Add the habits you want to build in Settings → Habits." />
      </Card>
    );
  }

  return (
    <Card title="Today's habits">
      <ul className="divide-y divide-line">
        {s.habits.map((h) => {
          const todayRec = recs.find((r) => r.date === today && r.data.name === h);
          const days = new Set(recs.filter((r) => r.data.name === h).map((r) => r.date));
          const weekDone = lastNDays(7).filter((d) => days.has(d)).length;
          return (
            <li key={h} className="flex items-center gap-3 py-3">
              <input
                type="checkbox"
                className="h-4 w-4 accent-green-500"
                checked={!!todayRec}
                onChange={() => toggleKeyed('habit', today, h, todayRec)}
              />
              <div className="flex-1">
                <div className="text-sm">{h}</div>
                <div className="text-xs text-muted">
                  Streak {streak(days, today)} day(s) · {weekDone}/7 this week
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Nutrition() {
  const rows = useRecords();
  const { settings: s } = useSettings();
  const today = dateKey();
  const water = sum(rows.filter((r) => r.collection === 'water' && r.date === today).map((r) => num(r.data.ml)));

  return (
    <>
      <Card title="Water today">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-semibold tabular-nums">{water} ml</div>
            <div className="text-xs text-muted">Target {s.waterTargetMl} ml</div>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => createRecord('water', today, { ml: 250 })}>+250</button>
            <button className="btn-ghost" onClick={() => createRecord('water', today, { ml: 500 })}>+500</button>
          </div>
        </div>
      </Card>
      <ModulePage def={MEAL} />
      <ModulePage def={WATER} />
      <ModulePage def={WEIGHT} />
    </>
  );
}

function Analytics() {
  const rows = useRecords();
  const { settings: s } = useSettings();
  const days = lastNDays(7);
  const on = (collection: string, d: string) => rows.filter((r) => r.collection === collection && r.date === d);

  const studyBars = days.map((d) => ({ label: weekday(d), value: sum(on('session', d).map((r) => num(r.data.minutes))) }));
  const screenBars = days.map((d) => ({ label: weekday(d), value: sum(on('screen', d).map((r) => num(r.data.minutes))) }));

  const prayerPct = avg(days.map((d) => on('prayer', d).length / 5)) * 100;
  const habitPct = s.habits.length
    ? avg(days.map((d) => s.habits.filter((h) => on('habit', d).some((r) => r.data.name === h)).length / s.habits.length)) * 100
    : 0;
  const sleepDurations = days
    .flatMap((d) => on('sleep', d))
    .map((r) => durationMin(String(r.data.bedtime), String(r.data.wake)))
    .filter((m): m is number => m !== null);
  const workouts = days.reduce((n, d) => n + on('workout', d).filter((r) => r.data.type !== 'Rest day').length, 0);
  const waterAvg = avg(days.map((d) => sum(on('water', d).map((r) => num(r.data.ml)))));
  const moods = days.flatMap((d) => on('mood', d)).map((r) => num(r.data.mood));

  return (
    <>
      <Stats
        items={[
          { label: 'Prayers done · avg/day', value: `${Math.round(prayerPct)}%` },
          { label: 'Habit completion', value: `${Math.round(habitPct)}%` },
          { label: 'Avg sleep', value: sleepDurations.length ? fmtDuration(avg(sleepDurations)) : '—' },
          { label: 'Workouts', value: String(workouts) },
          { label: 'Avg water', value: `${Math.round(waterAvg)} ml` },
          { label: 'Avg mood', value: moods.length ? `${avg(moods).toFixed(1)}/5` : '—' },
        ]}
      />
      <Card title="Study minutes · 7 days">
        <Bars items={studyBars} unit="m" />
      </Card>
      <Card title="Screen minutes · 7 days">
        <Bars items={screenBars} unit="m" />
      </Card>
    </>
  );
}

function Digital() {
  const rows = useRecords();
  const { settings: s } = useSettings();
  const today = dateKey();
  const screen = sum(rows.filter((r) => r.collection === 'screen' && r.date === today).map((r) => num(r.data.minutes)));
  const pct = s.screenLimitMin ? (screen / s.screenLimitMin) * 100 : 0;
  const screenOf = (d: string, period: string) =>
    sum(rows.filter((r) => r.collection === 'screen' && r.date === d && r.data.period === period).map((r) => num(r.data.minutes)));
  const week = lastNDays(7);

  return (
    <>
      <Card title="Today's screen time">
        <div className="flex items-center gap-4">
          <Ring value={pct} size={96} label="of limit" />
          <div>
            <div className="text-2xl font-semibold tabular-nums">{fmtDuration(screen)}</div>
            <div className="text-xs text-muted">
              Limit {fmtDuration(s.screenLimitMin)}
              {screen > s.screenLimitMin ? ' · over limit' : ''}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          This web app cannot see what other apps you use, so log your screen time manually. Automatic per-app usage
          needs the native Android version (see ROADMAP.md).
        </p>
      </Card>
      <Card title="Morning and night screen time">
        <Stats
          items={[
            { label: 'Morning · today', value: fmtDuration(screenOf(today, 'Morning')) },
            { label: 'Night · today', value: fmtDuration(screenOf(today, 'Night')) },
            { label: 'Morning avg · 7 days', value: fmtDuration(Math.round(avg(week.map((d) => screenOf(d, 'Morning'))))) },
            { label: 'Night avg · 7 days', value: fmtDuration(Math.round(avg(week.map((d) => screenOf(d, 'Night'))))) },
          ]}
        />
        <p className="mt-3 text-xs text-muted">Log the morning and night periods below. Those are the times to watch.</p>
      </Card>
      <FocusTimer />
      <ModulePage def={SCREEN} />
      <ModulePage def={FOCUS} />
    </>
  );
}

function FocusTimer() {
  const [planned, setPlanned] = useState(25);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => {
      if (Date.now() >= endAt) {
        clearInterval(id);
        setEndAt(null);
        createRecord('focus', dateKey(), { kind: 'Focus session', minutes: planned, notes: 'Timer completed' });
      } else {
        setTick((t) => t + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [endAt, planned]);

  const left = endAt === null ? 0 : Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  const running = endAt !== null;

  return (
    <Card title="Focus timer">
      <div className="flex items-center justify-between gap-3">
        <div className="font-mono text-4xl tabular-nums">
          {pad(Math.floor(left / 60))}:{pad(left % 60)}
        </div>
        {!running && (
          <label className="flex items-center gap-2 text-xs text-muted">
            Minutes
            <input
              className="field w-20"
              type="number"
              min={1}
              max={180}
              value={planned}
              onChange={(e) => setPlanned(Math.min(180, Math.max(1, Number(e.target.value) || 1)))}
            />
          </label>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        {running ? (
          <button className="btn-ghost" onClick={() => setEndAt(null)}>
            Stop (not logged)
          </button>
        ) : (
          <button className="btn" onClick={() => setEndAt(Date.now() + planned * 60000)}>
            Start focus
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        The timer runs while this page is open. A completed session is logged automatically.
      </p>
    </Card>
  );
}
