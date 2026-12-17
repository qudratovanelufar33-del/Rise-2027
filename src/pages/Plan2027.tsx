import { CalendarRange, Repeat } from 'lucide-react';
import { Card, Stats } from '../components/ui';
import { ModulePage } from '../components/ModulePage';
import { useRecords, useSettings } from '../lib/hooks';
import { MONTHLY_REVIEW, WEEKLY_REVIEW } from '../lib/modules';
import { AREAS, MONTH_FOCUS, PLAN_YEAR, READING_TARGET, START_HABITS, monthKey } from '../lib/plan2027';
import { PRAYERS, PRAYER_LABELS } from '../lib/prayer';
import { num, sum } from '../lib/utils';

const pctOf = (n: number, d: number) => (d > 0 ? Math.min(100, Math.round((n / d) * 100)) : 0);

/** Heat-map cell: the darker the accent, the higher the share. Null means no days yet. */
const heat = (v: number | null) => ({
  background: v === null ? undefined : `color-mix(in srgb, var(--accent) ${Math.round(v * 0.7)}%, transparent)`,
});

export function Plan2027() {
  const rows = useRecords();
  const { settings: s, update } = useSettings();

  const now = new Date();
  const prefix = monthKey(now);
  const elapsed = now.getDate();
  const monthIdx = now.getFullYear() === PLAN_YEAR ? now.getMonth() : 0;
  const monthName = new Date(PLAN_YEAR, monthIdx, 1).toLocaleString('en', { month: 'long' });
  const sunday = now.getDay() === 0;

  const inMonth = (collection: string) =>
    rows.filter((r) => r.collection === collection && r.date.startsWith(prefix));

  // Goals are tagged with an area. Each area shows its goal count and average progress.
  const areaStats = AREAS.map((name) => {
    const goals = rows.filter((r) => r.collection === 'goal' && r.data.area === name);
    const pct = goals.length ? Math.round(sum(goals.map((r) => num(r.data.progress))) / goals.length) : 0;
    return { name, count: goals.length, pct };
  });

  const booksDone = rows.filter((r) => r.collection === 'book' && r.data.status === 'Completed').length;
  const learned = rows.filter((r) => r.collection === 'vocab' && r.data.learned === true).length;

  // Monthly report. Percentages use the days so far this month.
  const prayerPct = pctOf(inMonth('prayer').length, 5 * elapsed);
  const habitPct = pctOf(inMonth('habit').length, s.habits.length * elapsed);
  const workouts = inMonth('workout').filter((r) => r.data.type !== 'Rest day').length;
  const pages = sum(inMonth('book').map((r) => num(r.data.pagesRead)));
  const study = sum(inMonth('session').map((r) => num(r.data.minutes)));
  const goalsDone = rows.filter((r) => r.collection === 'goal' && r.data.done === true).length;
  const money = rows.find((r) => r.collection === 'monthly' && r.data.month === prefix);

  const missingHabits = START_HABITS.filter((h) => !s.habits.includes(h));

  // All five prayers for each month of the year: share of days marked done so far.
  const yearStarted = now.getFullYear() === PLAN_YEAR;
  const prayerGrid = Array.from({ length: 12 }, (_, m) => {
    const prefixM = `${PLAN_YEAR}-${String(m + 1).padStart(2, '0')}`;
    const days = !yearStarted || m > now.getMonth() ? 0 : m === now.getMonth() ? elapsed : new Date(PLAN_YEAR, m + 1, 0).getDate();
    const cells = PRAYERS.map((p) =>
      days ? pctOf(rows.filter((r) => r.collection === 'prayer' && r.data.name === p && r.date.startsWith(prefixM)).length, days) : null,
    );
    const all = days ? Math.round(sum(cells.map((c) => c ?? 0)) / PRAYERS.length) : null;
    return { month: new Date(PLAN_YEAR, m, 1).toLocaleString('en', { month: 'short' }), cells, all };
  });

  return (
    <div className="space-y-4">
      <Card title="This month" icon={CalendarRange}>
        <div className="text-lg font-semibold">
          {monthName} {PLAN_YEAR}
        </div>
        <p className="mt-1 text-sm">{MONTH_FOCUS[monthIdx]}</p>
        <p className="mt-2 text-xs text-muted">
          All twelve areas stay active all year. This month's focus sets the priority, not the only work.
        </p>
        {now.getFullYear() !== PLAN_YEAR && (
          <p className="mt-2 text-xs text-muted">The plan starts on 1 January {PLAN_YEAR}.</p>
        )}
      </Card>

      {sunday && (
        <Card title="Sunday">
          <p className="text-sm">It's Sunday. Take ten minutes to review your week below.</p>
        </Card>
      )}

      <Card title="Targets">
        <Stats
          items={[
            { label: `Books completed of ${READING_TARGET}`, value: `${booksDone}` },
            { label: 'Vocabulary learned', value: `${learned}` },
            { label: 'Study minutes this month', value: `${study}` },
            { label: 'Pages read this month', value: `${pages}` },
          ]}
        />
      </Card>

      <Card title="Twelve areas">
        <ul className="space-y-3">
          {areaStats.map((a) => (
            <li key={a.name}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{a.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted">
                  {a.count} {a.count === 1 ? 'goal' : 'goals'} · {a.pct}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
                <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${a.pct}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Choose an area for each goal in More → Goals.</p>
      </Card>

      {missingHabits.length > 0 && (
        <Card title="2027 habits" icon={Repeat}>
          <p className="text-sm">
            {missingHabits.length} habit{missingHabits.length === 1 ? '' : 's'} from your plan not in your list yet.
          </p>
          <p className="mt-1 text-xs text-muted">{missingHabits.join(' · ')}</p>
          <button className="btn mt-3" onClick={() => update({ habits: [...s.habits, ...missingHabits] })}>
            Add missing habits
          </button>
        </Card>
      )}

      <Card title="Monthly report · this month">
        <Stats
          items={[
            { label: 'Prayers done', value: `${prayerPct}%` },
            { label: 'Habit completion', value: `${habitPct}%` },
            { label: 'Workouts', value: `${workouts}` },
            { label: 'Goals achieved (all time)', value: `${goalsDone}` },
          ]}
        />
        {money && (
          <p className="mt-3 text-xs text-muted">
            Money: saved {num(money.data.saved)}, net {num(money.data.income) - num(money.data.expenses)}.
          </p>
        )}
      </Card>

      <Card title={`Prayers · ${PLAN_YEAR}`}>
        <div className="grid grid-cols-[3rem_repeat(5,minmax(0,1fr))_2.75rem] gap-1 text-[11px] tabular-nums">
          <div className="text-muted">Month</div>
          {PRAYERS.map((p) => (
            <div key={p} className="text-center text-muted">
              {PRAYER_LABELS[p]}
            </div>
          ))}
          <div className="text-center text-muted">All</div>
          {prayerGrid.flatMap((row) => [
            <div key={`${row.month}-name`} className="self-center">
              {row.month}
            </div>,
            ...row.cells.map((c, i) => (
              <div key={`${row.month}-${PRAYERS[i]}`} className="rounded-md py-1 text-center" style={heat(c)}>
                {c === null ? '–' : `${c}%`}
              </div>
            )),
            <div key={`${row.month}-all`} className="rounded-md py-1 text-center font-semibold" style={heat(row.all)}>
              {row.all === null ? '–' : `${row.all}%`}
            </div>,
          ])}
        </div>
        <p className="mt-3 text-xs text-muted">
          {yearStarted
            ? 'Share of days each prayer was marked done in the Deen tab. Months not reached yet stay empty.'
            : `The year starts on 1 January ${PLAN_YEAR}. Prayers are marked done in the Deen tab.`}
        </p>
      </Card>

      <ModulePage def={WEEKLY_REVIEW} />
      <ModulePage def={MONTHLY_REVIEW} />
    </div>
  );
}
