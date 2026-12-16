import { Activity, CheckCircle2 } from 'lucide-react';
import { Card, EmptyState, Ring } from '../components/ui';
import { useNow, useRecords, useSettings } from '../lib/hooks';
import { createRecord, toggleKeyed } from '../lib/db';
import { nextPrayer, prayerTimes, PRAYERS, PRAYER_LABELS } from '../lib/prayer';
import { avg, dateKey, durationMin, fmtDuration, num, pad, sum } from '../lib/utils';
import type { Route } from '../lib/types';

const QUOTES = [
  'Build yourself. Every single day.',
  'Small, repeated actions become who you are.',
  'Discipline is the bridge between goals and results.',
  'Protect the first hour of your day.',
  'Consistency beats intensity when intensity cannot last.',
  'Put the phone down and pick up the work.',
  'Rest is part of the plan, not an exception to it.',
];

export default function Home({ go }: { go: (r: Route) => void }) {
  const now = useNow();
  const rows = useRecords();
  const { settings: s } = useSettings();

  const today = dateKey(now);
  const todays = rows.filter((r) => r.date === today);
  const of = (collection: string) => todays.filter((r) => r.collection === collection);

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

  // Each part is 0..1; the completion ring shows their average.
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
    { label: 'Prayer', value: donePrayers.length / 5 },
    { label: 'Habits', value: s.habits.length ? habitsDone.length / s.habits.length : 0 },
    { label: 'Sleep', value: sleepMin ? Math.min(1, sleepMin / (s.sleepTargetHours * 60)) : 0 },
    { label: 'Exercise', value: trained || restDay ? 1 : 0 },
    { label: 'Study', value: Math.min(1, studyMin / Math.max(1, s.studyTargetMin)) },
    { label: 'Water', value: Math.min(1, water / Math.max(1, s.waterTargetMl)) },
  ];

  const openTasks = rows.filter((r) => r.collection === 'task' && r.data.done !== true).slice(0, 3);
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const quote = QUOTES[dayOfYear % QUOTES.length];

  return (
    <>
      <Card>
        <div className="flex items-center gap-5">
          <Ring value={completion} label="today" />
          <div className="min-w-0">
            <div className="text-sm text-muted">
              {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
            <div className="text-3xl font-semibold tabular-nums">
              {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="mt-1 text-sm">
              {s.displayName ? `Build yourself, ${s.displayName}.` : 'Build yourself. Every single day.'}
            </div>
          </div>
        </div>
      </Card>

      <Card title="Today at a glance" icon={Activity}>
        <div className="grid grid-cols-3 gap-y-5">
          {glance.map((g) => (
            <div key={g.label} className="flex flex-col items-center gap-2">
              <Ring value={g.value * 100} size={76} />
              <span className="text-[11px] font-medium text-muted">{g.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Next prayer" action={<button className="btn-ghost" onClick={() => go('deen')}>Deen</button>}>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-lg font-semibold">{PRAYER_LABELS[np.name]}</div>
            <div className="text-sm text-muted tabular-nums">{times[np.name]}</div>
          </div>
          <div className="font-mono text-2xl tabular-nums">
            {pad(hh)}:{pad(mm)}:{pad(ss)}
          </div>
        </div>
        <div className="mt-2 text-xs text-muted">
          {donePrayers.length}/5 prayers marked done today
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card title="Sleep" action={<button className="btn-ghost" onClick={() => go('sleep')}>Open</button>}>
          <div className="text-2xl font-semibold tabular-nums">{sleepMin === null ? '—' : fmtDuration(sleepMin)}</div>
          <div className="text-xs text-muted">
            Target {s.sleepTargetHours} h · {sleepRow ? 'logged' : 'not logged yet'}
          </div>
        </Card>
        <Card title="Exercise">
          <div className="text-lg font-semibold">{trained ? 'Trained' : restDay ? 'Rest day' : 'Not yet'}</div>
          <div className="text-xs text-muted">{workouts.length} entries today</div>
        </Card>
        <Card title="Study">
          <div className="text-2xl font-semibold tabular-nums">
            {studyMin}
            <span className="text-sm text-muted"> / {s.studyTargetMin} min</span>
          </div>
        </Card>
        <Card title="Screen time" action={<button className="btn-ghost" onClick={() => go('digital')}>Open</button>}>
          <div className="text-2xl font-semibold tabular-nums">{fmtDuration(screen)}</div>
          <div className="text-xs text-muted">Limit {fmtDuration(s.screenLimitMin)}</div>
        </Card>
      </div>

      <Card title="Water">
        <div className="flex items-center justify-between">
          <div className="text-2xl font-semibold tabular-nums">{water} ml</div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => createRecord('water', today, { ml: 250 })}>+250</button>
            <button className="btn-ghost" onClick={() => createRecord('water', today, { ml: 500 })}>+500</button>
          </div>
        </div>
        <div className="mt-2 text-xs text-muted">Target {s.waterTargetMl} ml</div>
      </Card>

      <Card
        title={`Habits · ${habitsDone.length}/${s.habits.length}`}
        action={<button className="btn-ghost" onClick={() => go('habits')}>Edit</button>}
      >
        {s.habits.length === 0 ? (
          <p className="text-sm text-muted">No habits yet. Add them in Settings.</p>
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

      <Card title="Upcoming tasks" action={<button className="btn-ghost" onClick={() => go('study')}>Study</button>}>
        {openTasks.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="All caught up" text="No open tasks. Add university tasks in the Study tab." />
        ) : (
          <ul className="space-y-2">
            {openTasks.map((t) => (
              <li key={t.id} className="text-sm">
                {String(t.data.title)}
                {t.data.due ? <span className="text-xs text-muted"> · due {String(t.data.due)}</span> : null}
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
