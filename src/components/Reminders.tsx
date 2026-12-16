import { useEffect, useRef } from 'react';
import { useNow, useRecords, useSettings } from '../lib/hooks';
import { blocksFor, hm } from '../lib/blocks';
import { dateKey } from '../lib/utils';

/**
 * Sends a short notification when a planned block starts. Works while the app
 * is open or in the background on a device that still runs the page. Phones
 * that fully close the app need a push server, which this version does not have.
 */
export function Reminders() {
  const rows = useRecords();
  const { settings } = useSettings();
  const now = useNow(15000);
  const fired = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!settings.notifications || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const today = dateKey(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    for (const b of blocksFor(rows, today)) {
      const key = `${today}-${b.id}`;
      if (b.start !== nowMin || fired.current.has(key)) continue;
      fired.current.add(key);
      const body = `${hm(b.start)}–${hm(b.end)} · ${b.category}`;
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => reg.showNotification(b.title, { body, tag: b.id, icon: './icon.svg' }))
          .catch(() => new Notification(b.title, { body, tag: b.id }));
      } else {
        new Notification(b.title, { body, tag: b.id });
      }
    }
  }, [now, rows, settings.notifications]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
