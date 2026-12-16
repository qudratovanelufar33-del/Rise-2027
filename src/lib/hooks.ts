import { useCallback, useEffect, useState } from 'react';
import { CHANGE_EVENT, getSettings, listRecords, saveSettings } from './db';
import { DEFAULT_SETTINGS, type RecordRow, type Settings } from './types';

/** Every stored record, refreshed whenever anything is written. */
export function useRecords(): RecordRow[] {
  const [rows, setRows] = useState<RecordRow[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => {
      listRecords()
        .then((r) => {
          if (alive) setRows(r);
        })
        .catch((err) => console.error('Failed to load records', err));
    };
    load();
    window.addEventListener(CHANGE_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(CHANGE_EVENT, load);
    };
  }, []);
  return rows;
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => {
      getSettings()
        .then((s) => {
          if (alive) {
            setSettings(s);
            setLoaded(true);
          }
        })
        .catch((err) => console.error('Failed to load settings', err));
    };
    load();
    window.addEventListener(CHANGE_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(CHANGE_EVENT, load);
    };
  }, []);

  // Merges into the latest stored settings, so concurrent edits are not overwritten.
  const update = useCallback(async (patch: Partial<Settings>) => {
    const current = await getSettings();
    await saveSettings({ ...current, ...patch });
  }, []);

  return { settings, loaded, update };
}

/** A clock that re-renders every `ms` milliseconds (for countdowns and the live time). */
export function useNow(ms = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
