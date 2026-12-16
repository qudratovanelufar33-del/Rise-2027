import { Activity, CalendarDays, CheckCircle2, Clock } from 'lucide-react';
import { Card, EmptyState, Ring } from '../components/ui';
import { DayProgress } from '../components/DayProgress';
import { DayPie } from '../components/DayPie';
import { useNow, useRecords, useSettings } from '../lib/hooks';
import { createRecord, saveRecord, toggleKeyed } from '../lib/db';
import { makeT } from '../lib/i18n';
import { blocksFor, hm } from '../lib/blocks';
import { nextPrayer, prayerTimes, PRAYERS, PRAYER_LABELS } from '../lib/prayer';
import { avg, dateKey, durationMin, fmtDuration, hijriLabel, num, pad, sum } from '../lib/utils';
import type { Route } from '../lib/types';

const QUOTES_EN = [
  'Small, repeated actions become who you are.',
  'Discipline is the bridge between goals and results.',
  'Protect the first hour of your day.',
  'Consistency beats intensity when intensity cannot last.',
  'Put the phone down and pick up the work.',
  'Rest is part of the plan, not an exception to it.',
  'Build yourself. Every single day.',
];
const QUOTES_UZ = [
  'Kichik, takroriy amallar sizni siz qiladi.',
  "Intizom — maqsad bilan natija orasidagi ko'prik.",
  "Kunning birinchi soatini asrang.",
  "Shiddat davom eta olmasa, izchillik g'olib chiqadi.",
  "Telefonni qo'ying va ishga qayting.",
  'Dam olish reja qismi, istisno emas.',
  "O'zingizni quring. Har kuni.",
];

export default function Home({ go }: { go: (r: Route) => void }) {
  const now = useNow();
  const rows = useRecords();
  const { settings: s, update } = useSettings();
  const t = makeT(s.language);
  const uz = s.language === 'uz';

  const today = dateKey(now);
  const todays = rows.filter((r) => r.date === today);
  const of = (collection: string) => todays.filter((r) => r.collection === collection);

  // Day clock
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const blocks = blocksFor(rows, today);
  const current = blocks.find((b) => nowMin >= b.start && nowMin < b.end);
  const next = blocks.find((b) => b.start > nowMin);
  const dayPct = Math.round((nowMin / 1440) * 100);

  // Prayer
  const times = prayerTimes({
    date: today,
    lat: s.lat,
    lng: s.lng,
    utcOffset: s.utcOffset,
    method: s.prayerMethod,
    asrFactor: s.asrFactor,
    adjustMin: s.prayerAdjustMin,
  });
  const np = nextPrayer(times, now);
  const left = Math.max(0, np.at.getTime() - now.getTime());
  const hh = Math.floor(left / 3600000);
  const mm = Math.floor((left % 3600000) / 60000);
  const ss = Math.floor((left % 60000) / 1000);

  const prayerRecs = of('prayer');
  const donePrayers = PRAYERS.filter((p) => prayerRecs.some((r) => r.data.name === p));

  const habitRecs = of('habit');
  const habitsDone = s.habits.filter((h) => habitRecs.some((r) => r.data.name === h));

  const studyMin = sum(of('session').map((r) => num(r.data.minutes)));
  const water = sum(of('water').map((r) => num(r.data.ml)));
  const screen = sum(of('screen').map((r) => num(r.data.minutes)));

  const sleepRow = of('sleep')[0];
  const sleepMin = sleepRow ? durationMin(String(sleepRow.data.bedtime), String(sleepRow.data.wake)) : null;

  const workouts = of('workout');
  const trained = workouts.some((r) => r.data.type !== 'Rest day');
  const restDay = workouts.some((r) => r.data.type === 'Rest day');

  const completion =
    avg([
      donePrayers.length / 5,
      s.habits.length ? habitsDone.length / s.habits.length : 0,
      Math.min(1, studyMin / Math.max(1, s.studyTargetMin)),
      Math.min(1, water / Math.max(1, s.waterTargetMl)),
      sleepRow ? 1 : 0,
      trained || restDay ? 1 : 0,
    ]) * 100;

  const glance = [
    { label: t('home.prayer'), value: donePrayers.length / 5 },
    { label: t('home.habits'), value: s.habits.length ? habitsDone.length / s.habits.length : 0 },
    { label: t('home.sleep'), value: sleepMin ? Math.min(1, sleepMin / (s.sleepTargetHours * 60)) : 0 },
    { label: t('home.exercise'), value: trained || restDay ? 1 : 0 },
    { label: t('home.study'), value: Math.min(1, studyMin / Math.max(1, s.studyTargetMin)) },
    { label: t('home.water'), value: Math.min(1, water / Math.max(1, s.waterTargetMl)) },
  ];

  const openTasks = rows.filter((r) => r.collection === 'task' && r.data.done !== true).slice(0, 3);
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const quotes = uz ? QUOTES_UZ : QUOTES_EN;
  const quote = quotes[dayOfYear % quotes.length];

  const togglePrayer = (name: string) => toggleKeyed('prayer', today, name, prayerRecs.find((r) => r.data.name === name));

  const toggleBlock = (b: (typeof blocks)[number]) =>
    saveRecord({ ...b.rec, data: { ...b.rec.data, done: !b.done }, updatedAt: new Date().toISOString() });

  const weekday = now.toLocaleDateString(uz ? 'uz-UZ' : undefined, { weekday: 'long' });
  const gregorian = now.toLocaleDateString(uz ? 'uz-UZ' : undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const hijri = hijriLabel(now, uz ? 'uz' : 'en');

  const notifSupported = typeof Notification !== 'undefined';
  const enableReminders = async () => {
    const perm = await Notification.requestPermission();
    await update({ notifications: perm === 'granted' });
  };

  return (
    <>
      {/* Day diagram */}
      <Card>
        <div className="flex flex-col items-center gap-5">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">{weekday}</div>
            <div className="mt-1 text-lg font-semibold">{gregorian}</div>
            {hijri && <div className="text-sm text-muted">{hijri}</div>}
          </div>

          <DayProgress nowMin={nowMin} size={232}>
            <div className="text-[11px] uppercase tracking-widest text-muted">{uz ? 'Qolgan' : 'Left'}</div>
            <div className="text-4xl font-semibold tabular-nums">{100 - dayPct}%</div>
            <div className="mt-1 text-xs text-muted">
              {pad(now.getHours())}:{pad(now.getMinutes())} · {t('home.passed')}
            </div>
          </DayProgress>

          <div className="grid w-full grid-cols-2 gap-3">
            <Stat label={t('home.passed')} value={fmtDuration(nowMin)} />
            <Stat label={t('home.remaining')} value={fmtDuration(1440 - nowMin)} />
          </div>
        </div>
      </Card>

      {/* Pie chart of today's plan */}
      <Card title={uz ? 'Bugungi reja diagrammasi' : "Today's plan chart"} icon={CalendarDays}>
        <div className="flex justify-center">
          <DayPie blocks={blocks} nowMin={nowMin} />
        </div>
        {blocks.length === 0 && <p className="mt-2 text-center text-xs text-muted">{t('home.noPlan')}</p>}
      </Card>

      {/* Now / next */}
      <Card title={t('home.now')} icon={Clock}>
        {current ? (
          <div className="rounded-xl p-3" style={{ borderLeft: `4px solid ${current.color}`, background: `color-mix(in srgb, ${current.color} 12%, transparent)` }}>
            <div className="text-xs font-semibold" style={{ color: current.color }}>
              {current.category} · {hm(current.start)}–{hm(current.end)}
            </div>
            <div className="mt-0.5 text-lg font-semibold">{current.title}</div>
            <div className="mt-1 text-xs text-muted">
              {fmtDuration(current.end - nowMin)} {t('home.leftIn')}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">{uz ? "Hozir rejalashtirilgan ish yo'q." : 'Nothing planned right now.'}</p>
        )}
        {next && (
          <div className="mt-3 text-xs text-muted">
            {t('home.next')}: <span className="font-medium text-fg">{next.title}</span> · {hm(next.start)} ({t('home.in')}{' '}
            {fmtDuration(next.start - nowMin)})
          </div>
        )}
      </Card>

      {/* Colored daily plan */}
      <Card title={t('home.today')} icon={CalendarDays}>
        {blocks.length === 0 ? (
          <EmptyState icon={CalendarDays} title={t('home.noPlan')} text={t('home.noPlanText')} />
        ) : (
          <ul className="space-y-2">
            {blocks.map((b) => {
              const active = nowMin >= b.start && nowMin < b.end;
              return (
                <li
                  key={b.id}
                  className="flex items-center gap-3 rounded-xl border border-line p-3 transition-opacity"
                  style={{ borderLeft: `4px solid ${b.color}`, opacity: b.done ? 0.55 : 1 }}
                >
                  {!b.daily ? (
                    <input
                      type="checkbox"
                      aria-label={b.title}
                      className="h-4 w-4 accent-green-500"
                      checked={b.done}
                      onChange={() => toggleBlock(b)}
                    />
                  ) : (
                    <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: b.color }} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-sm font-medium ${b.done ? 'line-through' : ''}`}>{b.title}</div>
                    <div className="text-xs" style={{ color: b.color }}>
                      {hm(b.start)}–{hm(b.end)} · {b.category}
                      {b.daily ? ` · ${uz ? 'har kuni' : 'daily'}` : ''}
                    </div>
                  </div>
                  {active && (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-black" style={{ background: b.color }}>
                      {t('home.nowTag')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {notifSupported && !s.notifications && Notification.permission !== 'denied' && (
          <button className="btn mt-4 w-full" onClick={enableReminders}>
            {t('home.enableReminders')}
          </button>
        )}
      </Card>

      {/* Prayer */}
      <Card title={t('home.next')} action={<button className="btn-ghost" onClick={() => go('deen')}>{t('home.deen')}</button>}>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-lg font-semibold">{PRAYER_LABELS[np.name]}</div>
            <div className="text-sm text-muted tabular-nums">{times[np.name]}</div>
          </div>
          <div className="font-mono text-2xl tabular-nums">
            {pad(hh)}:{pad(mm)}:{pad(ss)}
          </div>
        </div>
        <div className="mt-2 text-xs text-muted">{t('home.prayersDone', { n: donePrayers.length })}</div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRAYERS.map((p) => {
            const done = donePrayers.includes(p);
            return (
              <button
                key={p}
                onClick={() => togglePrayer(p)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  done ? 'bg-accent text-black' : 'border border-line text-muted hover:text-fg'
                }`}
              >
                {PRAYER_LABELS[p]}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Today at a glance */}
      <Card title={t('home.glance')} icon={Activity}>
        <div className="grid grid-cols-3 gap-y-5">
          {glance.map((g) => (
            <div key={g.label} className="flex flex-col items-center gap-2">
              <Ring value={g.value * 100} size={76} />
              <span className="text-[11px] font-medium text-muted">{g.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card title={t('home.sleep')} action={<button className="btn-ghost" onClick={() => go('sleep')}>{t('home.open')}</button>}>
          <div className="text-2xl font-semibold tabular-nums">{sleepMin === null ? '—' : fmtDuration(sleepMin)}</div>
          <div className="text-xs text-muted">
            {t('home.target')} {s.sleepTargetHours} h · {sleepRow ? t('home.logged') : t('home.notLogged')}
          </div>
        </Card>
        <Card title={t('home.exercise')}>
          <div className="text-lg font-semibold">
            {trained ? t('home.trained') : restDay ? t('home.restDay') : t('home.notYet')}
          </div>
          <div className="text-xs text-muted">{t('home.entries', { n: workouts.length })}</div>
        </Card>
        <Card title={t('home.study')}>
          <div className="text-2xl font-semibold tabular-nums">
            {studyMin}
            <span className="text-sm text-muted"> / {s.studyTargetMin} min</span>
          </div>
        </Card>
        <Card title={t('home.screen')} action={<button className="btn-ghost" onClick={() => go('digital')}>{t('home.open')}</button>}>
          <div className="text-2xl font-semibold tabular-nums">{fmtDuration(screen)}</div>
          <div className="text-xs text-muted">
            {t('home.limit')} {fmtDuration(s.screenLimitMin)}
          </div>
        </Card>
      </div>

      <Card title={t('home.water')}>
        <div className="flex items-center justify-between">
          <div className="text-2xl font-semibold tabular-nums">{water} ml</div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => createRecord('water', today, { ml: 250 })}>+250</button>
            <button className="btn-ghost" onClick={() => createRecord('water', today, { ml: 500 })}>+500</button>
          </div>
        </div>
        <div className="mt-2 text-xs text-muted">
          {t('home.target')} {s.waterTargetMl} ml
        </div>
      </Card>

      <Card
        title={`${t('home.habits')} · ${habitsDone.length}/${s.habits.length}`}
        action={<button className="btn-ghost" onClick={() => go('habits')}>{t('home.edit')}</button>}
      >
        {s.habits.length === 0 ? (
          <p className="text-sm text-muted">{t('home.noHabits')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {s.habits.map((h) => {
              const rec = habitRecs.find((r) => r.data.name === h);
              return (
                <li key={h} className="flex items-center gap-3 py-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-green-500"
                    checked={!!rec}
                    onChange={() => toggleKeyed('habit', today, h, rec)}
                  />
                  <span className="text-sm">{h}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title={t('home.upcoming')} action={<button className="btn-ghost" onClick={() => go('study')}>{t('tab.study')}</button>}>
        {openTasks.length === 0 ? (
          <EmptyState icon={CheckCircle2} title={t('home.allDone')} text={t('home.noTasks')} />
        ) : (
          <ul className="space-y-2">
            {openTasks.map((task) => (
              <li key={task.id} className="text-sm">
                {String(task.data.title)}
                {task.data.due ? <span className="text-xs text-muted"> · {String(task.data.due)}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <p className="text-sm italic text-muted">{quote}</p>
      </Card>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line p-3 text-center">
      <div className="text-lg font-semibold tabular-nums">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted">{label}</div>
    </div>
  );
}
