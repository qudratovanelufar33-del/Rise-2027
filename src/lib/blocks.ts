import type { RecordRow } from './types';
import { pad } from './utils';

/** Activity categories with their colors. The id is the Uzbek label stored in records. */
export const CATEGORIES: { id: string; color: string }[] = [
  { id: 'Namoz', color: '#a78bfa' },
  { id: "O'qish", color: '#38bdf8' },
  { id: 'Mashq', color: '#fb923c' },
  { id: 'Ish', color: '#facc15' },
  { id: 'Ovqat', color: '#34d399' },
  { id: 'Dam', color: '#f472b6' },
  { id: 'Uyqu', color: '#6366f1' },
  { id: 'Boshqa', color: '#94a3b8' },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export function colorOf(category: string): string {
  return CATEGORIES.find((c) => c.id === category)?.color ?? '#94a3b8';
}

/** Minutes after midnight as "HH:MM". Values past 24 h wrap around. */
export function hm(minutes: number): string {
  const x = ((minutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
}

export interface Block {
  id: string;
  title: string;
  start: number;
  end: number;
  category: string;
  color: string;
  done: boolean;
  daily: boolean;
  rec: RecordRow;
}

const toMin = (t: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/**
 * Blocks that apply to `date`: specific entries for that day, plus any
 * "every day" entries created on or before it. Sorted by start time.
 */
export function blocksFor(rows: RecordRow[], date: string): Block[] {
  const out: Block[] = [];
  for (const r of rows) {
    if (r.collection !== 'block') continue;
    const isToday = r.date === date;
    const isDaily = r.data.daily === true && r.date <= date;
    if (!isToday && !isDaily) continue;
    const start = toMin(String(r.data.start));
    const end = toMin(String(r.data.end));
    if (start === null || end === null) continue;
    const category = String(r.data.category || 'Boshqa');
    out.push({
      id: r.id,
      title: String(r.data.title),
      start,
      end: end <= start ? end + 1440 : end,
      category,
      color: colorOf(category),
      done: isToday && r.data.done === true,
      daily: isDaily && !isToday,
      rec: r,
    });
  }
  return out.sort((a, b) => a.start - b.start);
}
