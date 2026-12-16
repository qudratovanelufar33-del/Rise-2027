import { useEffect, useRef, useState } from 'react';
import { Card } from '../components/ui';
import { ModulePage } from '../components/ModulePage';
import { useNow, useRecords, useSettings } from '../lib/hooks';
import { newId, saveRecord, toggleKeyed } from '../lib/db';
import { METHOD_LABELS, nextPrayer, prayerTimes, PRAYERS, PRAYER_LABELS } from '../lib/prayer';
import { QURAN, NOTES } from '../lib/modules';
import { dateKey, num, pad } from '../lib/utils';

export default function Deen() {
  const now = useNow();
  const rows = useRecords();
  const { settings: s } = useSettings();
  const today = dateKey(now);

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

  const prayerRecs = rows.filter((r) => r.collection === 'prayer' && r.date === today);

  return (
    <>
      <Card title="Next prayer">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-lg font-semibold">{PRAYER_LABELS[np.name]}</div>
            <div className="text-sm text-muted tabular-nums">{times[np.name]}</div>
          </div>
          <div className="font-mono text-2xl tabular-nums">
            {pad(hh)}:{pad(mm)}:{pad(ss)}
          </div>
        </div>
      </Card>

      <Card
        title="Today's prayers"
        action={<span className="max-w-[55%] truncate text-xs text-muted">{s.locationName}</span>}
      >
        <div className="mb-2 text-xs text-muted">
          {METHOD_LABELS[s.prayerMethod]} · Asr {s.asrFactor === 1 ? 'Shafi' : 'Hanafi'}
          {s.prayerAdjustMin ? ` · adjusted ${s.prayerAdjustMin > 0 ? '+' : ''}${s.prayerAdjustMin} min` : ''}
        </div>
        <ul className="divide-y divide-line">
          {PRAYERS.map((p) => {
            const rec = prayerRecs.find((r) => r.data.name === p);
            return (
              <li key={p} className="flex items-center gap-3 py-2">
                <input
                  type="checkbox"
                  aria-label={`${PRAYER_LABELS[p]} completed`}
                  className="h-4 w-4 accent-green-500"
                  checked={!!rec}
                  onChange={() => toggleKeyed('prayer', today, p, rec)}
                />
                <span className="flex-1 text-sm">{PRAYER_LABELS[p]}</span>
                <span className="font-mono text-sm tabular-nums text-muted">{times[p]}</span>
              </li>
            );
          })}
          <li className="flex items-center gap-3 py-2 text-xs text-muted">
            <span className="flex-1">Sunrise (not a prayer)</span>
            <span className="font-mono tabular-nums">{times.sunrise}</span>
          </li>
        </ul>
        <p className="mt-3 text-xs text-muted">
          Times are calculated on this device. Compare them with your local official timetable and use "Adjust" in
          Settings if they differ.
        </p>
      </Card>

      <Tasbeeh today={today} />
      <ModulePage def={QURAN} />
      <ModulePage def={NOTES} />
    </>
  );
}

/** Tap counter for dhikr/tasbeeh. One record per day, updated on every tap. */
function Tasbeeh({ today }: { today: string }) {
  const rows = useRecords();
  const rec = rows.find((r) => r.collection === 'dhikr' && r.date === today);
  const [count, setCount] = useState(0);
  const idRef = useRef<string | null>(null);
  const createdRef = useRef<string>('');

  useEffect(() => {
    setCount(num(rec?.data.count));
    idRef.current = rec?.id ?? null;
    createdRef.current = rec?.createdAt ?? '';
  }, [rec?.id, rec?.data.count]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = async (next: number) => {
    const clamped = Math.max(0, next);
    setCount(clamped);
    const now = new Date().toISOString();
    if (!idRef.current) {
      idRef.current = newId();
      createdRef.current = now;
    }
    await saveRecord({
      id: idRef.current,
      collection: 'dhikr',
      date: today,
      createdAt: createdRef.current || now,
      updatedAt: now,
      data: { count: clamped },
    });
  };

  return (
    <Card title="Tasbeeh counter (today)">
      <div className="flex items-center justify-between gap-4">
        <div className="text-5xl font-semibold tabular-nums">{count}</div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => change(count - 1)} disabled={count === 0}>
            −1
          </button>
          <button className="btn-ghost" onClick={() => change(0)}>
            Reset
          </button>
          <button className="btn" onClick={() => change(count + 1)}>
            +1
          </button>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button className="btn-ghost" onClick={() => change(count + 33)}>
          +33
        </button>
        <button className="btn-ghost" onClick={() => change(count + 100)}>
          +100
        </button>
      </div>
    </Card>
  );
}
