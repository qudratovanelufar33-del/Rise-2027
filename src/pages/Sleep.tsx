import { Bars, Card, Stats } from '../components/ui';
import { ModulePage } from '../components/ModulePage';
import { useRecords, useSettings } from '../lib/hooks';
import { SLEEP } from '../lib/modules';
import { avg, durationMin, fmtDuration, lastNDays, num, stdDev, timeToMin, weekday } from '../lib/utils';

export default function Sleep() {
  const rows = useRecords();
  const { settings: s } = useSettings();
  const sleep = rows.filter((r) => r.collection === 'sleep');

  const durationOf = (r: (typeof sleep)[number]) =>
    durationMin(String(r.data.bedtime), String(r.data.wake));

  const week = lastNDays(7);
  const chart = week.map((d) => {
    const r = sleep.find((x) => x.date === d);
    const dur = r ? durationOf(r) : null;
    return { label: weekday(d), value: dur ? dur / 60 : 0 };
  });

  // Consistency: the spread of recent bedtimes. Times before noon are treated as after midnight.
  const recent = sleep.slice(0, 7);
  const bedMins = recent
    .map((r) => timeToMin(String(r.data.bedtime)))
    .filter((m): m is number => m !== null)
    .map((m) => (m < 720 ? m + 1440 : m));
  const consistency = bedMins.length < 2 ? null : Math.max(0, Math.round(100 - stdDev(bedMins)));

  const durations = recent.map(durationOf).filter((d): d is number => d !== null);

  return (
    <>
      <Card title="Last 7 nights (hours)">
        <Bars items={chart} unit="h" max={Math.max(10, s.sleepTargetHours + 1)} />
        <div className="mt-2 text-xs text-muted">Target {s.sleepTargetHours} h · bed {s.bedtime} · wake {s.wakeTime}</div>
      </Card>

      <Stats
        items={[
          { label: 'Avg sleep · recent', value: durations.length ? fmtDuration(avg(durations)) : '—' },
          { label: 'Consistency score', value: consistency === null ? '—' : `${consistency}/100` },
          {
            label: 'Avg morning energy',
            value: recent.length ? `${avg(recent.map((r) => num(r.data.energy))).toFixed(1)}/5` : '—',
          },
          { label: 'Nights logged', value: String(sleep.length) },
        ]}
      />
      <p className="text-xs text-muted">
        Consistency is a simple score from how much your bedtime varies night to night. Sleep stages (REM, deep, light)
        are not shown because this app has no sensor data for them.
      </p>

      <ModulePage def={SLEEP} />
    </>
  );
}
