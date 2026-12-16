import { useEffect, useState } from 'react';
import { Card } from '../components/ui';
import { useSettings } from '../lib/hooks';
import { exportBackup, parseBackup, restoreBackup } from '../lib/db';
import { METHOD_LABELS } from '../lib/prayer';
import { DEFAULT_SETTINGS, type Settings } from '../lib/types';
import { dateKey } from '../lib/utils';

function problem(d: Settings): string | null {
  const inRange = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;
  if (!inRange(d.lat, -90, 90)) return 'Latitude must be between -90 and 90.';
  if (!inRange(d.lng, -180, 180)) return 'Longitude must be between -180 and 180.';
  if (!inRange(d.utcOffset, -12, 14)) return 'UTC offset must be between -12 and 14.';
  if (!inRange(d.prayerAdjustMin, -30, 30)) return 'Prayer adjustment must be between -30 and 30 minutes.';
  if (!/^\d{2}:\d{2}$/.test(d.wakeTime) || !/^\d{2}:\d{2}$/.test(d.bedtime)) return 'Times must look like 07:00.';
  if (!inRange(d.sleepTargetHours, 4, 12)) return 'Sleep target must be between 4 and 12 hours.';
  if (!inRange(d.studyTargetMin, 1, 1440)) return 'Study target must be between 1 and 1440 minutes.';
  if (!inRange(d.waterTargetMl, 500, 6000)) return 'Water target must be between 500 and 6000 ml.';
  if (!inRange(d.screenLimitMin, 0, 1440)) return 'Screen limit must be between 0 and 1440 minutes.';
  return null;
}

export default function SettingsPage() {
  const { settings, loaded, update } = useSettings();
  const [d, setD] = useState<Settings | null>(null);
  const [habitsText, setHabitsText] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (loaded) {
      setD(settings);
      setHabitsText(settings.habits.join('\n'));
    }
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!d) return <p className="text-sm text-muted">Loading settings…</p>;

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setD((prev) => (prev ? { ...prev, [key]: value } : prev));

  const save = async () => {
    const habits = habitsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean)
      .slice(0, 20);
    const next = { ...d, habits };
    const err = problem(next);
    if (err) return setMsg(err);
    await update(next);
    setMsg('Settings saved.');
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return setMsg('Location is not available in this browser.');
    setMsg('Getting your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set('lat', Number(pos.coords.latitude.toFixed(4)));
        set('lng', Number(pos.coords.longitude.toFixed(4)));
        setMsg('Location filled in. Press Save to apply.');
      },
      () => setMsg('Could not read your location. Enter coordinates manually.'),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const exportNow = async () => {
    const text = await exportBackup();
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rise-2027-backup-${dateKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg('Backup downloaded. Keep it somewhere private.');
  };

  const importFile = async (file: File) => {
    try {
      const backup = parseBackup(await file.text());
      if (!window.confirm(`Replace ALL current data with ${backup.records.length} records from this backup?`)) return;
      await restoreBackup(backup);
      setMsg('Backup restored.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  const resetAll = async () => {
    if (!window.confirm('Delete ALL RISE 2027 data on this device? Export a backup first if you need it.')) return;
    if (!window.confirm('Are you sure? This cannot be undone.')) return;
    await restoreBackup({
      app: 'RISE 2027',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: DEFAULT_SETTINGS,
      records: [],
    });
    setMsg('All data deleted.');
  };

  return (
    <>
      <Card title="Profile & location">
        <div className="grid grid-cols-2 gap-3">
          <Text label="Display name" value={d.displayName} onChange={(v) => set('displayName', v)} />
          <Text label="Location name" value={d.locationName} onChange={(v) => set('locationName', v)} />
          <Num label="Latitude" value={d.lat} step={0.0001} onChange={(v) => set('lat', v)} />
          <Num label="Longitude" value={d.lng} step={0.0001} onChange={(v) => set('lng', v)} />
          <Num label="UTC offset (hours)" value={d.utcOffset} step={0.5} onChange={(v) => set('utcOffset', v)} />
          <div className="flex items-end">
            <button className="btn-ghost w-full" onClick={useMyLocation}>
              Use my location
            </button>
          </div>
        </div>
      </Card>

      <Card title="Prayer times">
        <div className="grid grid-cols-1 gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted">
            Calculation method
            <select className="field" value={d.prayerMethod} onChange={(e) => set('prayerMethod', e.target.value as Settings['prayerMethod'])}>
              {(Object.keys(METHOD_LABELS) as Settings['prayerMethod'][]).map((k) => (
                <option key={k} value={k}>
                  {METHOD_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            Asr juristic method
            <select className="field" value={d.asrFactor} onChange={(e) => set('asrFactor', Number(e.target.value) as 1 | 2)}>
              <option value={1}>Shafi / Maliki / Hanbali (shadow ×1)</option>
              <option value={2}>Hanafi (shadow ×2)</option>
            </select>
          </label>
          <Num label="Adjust all times (minutes, −30 to 30)" value={d.prayerAdjustMin} step={1} onChange={(v) => set('prayerAdjustMin', v)} />
        </div>
      </Card>

      <Card title="Sleep & study targets">
        <div className="grid grid-cols-2 gap-3">
          <Text label="Bedtime (HH:MM)" value={d.bedtime} onChange={(v) => set('bedtime', v)} />
          <Text label="Wake-up (HH:MM)" value={d.wakeTime} onChange={(v) => set('wakeTime', v)} />
          <Num label="Sleep target (hours)" value={d.sleepTargetHours} step={0.5} onChange={(v) => set('sleepTargetHours', v)} />
          <Num label="Study target (min/day)" value={d.studyTargetMin} step={5} onChange={(v) => set('studyTargetMin', v)} />
          <Num label="Water target (ml/day)" value={d.waterTargetMl} step={100} onChange={(v) => set('waterTargetMl', v)} />
          <Num label="Screen limit (min/day)" value={d.screenLimitMin} step={5} onChange={(v) => set('screenLimitMin', v)} />
        </div>
      </Card>

      <Card title="Habits">
        <label className="flex flex-col gap-1 text-xs text-muted">
          One habit per line (up to 20)
          <textarea className="field" rows={5} value={habitsText} onChange={(e) => setHabitsText(e.target.value)} />
        </label>
      </Card>

      <Card title="Appearance & notifications">
        <div className="grid grid-cols-1 gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted">
            Theme
            <select className="field" value={d.theme} onChange={(e) => set('theme', e.target.value as Settings['theme'])}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">Follow system</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-green-500" checked={d.notifications} onChange={(e) => set('notifications', e.target.checked)} />
            Notification preferences on
          </label>
          <p className="text-xs text-muted">
            This preference is saved, but scheduled reminders are not active in this version (see ROADMAP.md).
          </p>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <button className="btn" onClick={save}>
          Save settings
        </button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>

      <Card title="Backup & data">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={exportNow}>
              Export JSON backup
            </button>
            <label className="btn-ghost cursor-pointer">
              Import JSON backup
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importFile(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <p className="text-xs text-muted">
            Your data is stored only in this browser. Export regularly. Backups contain personal data: do not commit them to
            GitHub or share them publicly.
          </p>
          <button className="btn-ghost w-fit text-red-400" onClick={resetAll}>
            Delete all data on this device
          </button>
        </div>
      </Card>
    </>
  );
}

function Text({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <input className="field" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Num({ label, value, step, onChange }: { label: string; value: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <input className="field" type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
