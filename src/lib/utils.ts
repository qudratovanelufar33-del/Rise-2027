export const pad = (n: number): string => String(n).padStart(2, '0');

/** Local calendar day as YYYY-MM-DD. */
export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n));
}

/** The last n day keys, oldest first, ending on `from` (default today). */
export function lastNDays(n: number, from: string = dateKey()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(from, i - n + 1));
}

export function weekday(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short' });
}

/** "HH:MM" to minutes after midnight, or null when invalid. */
export function timeToMin(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

/** Sleep length between two clock times; handles bedtimes that cross midnight. */
export function durationMin(bed: string, wake: string): number | null {
  const b = timeToMin(bed);
  const w = timeToMin(wake);
  if (b === null || w === null) return null;
  const d = w - b;
  return d <= 0 ? d + 1440 : d;
}

export function fmtDuration(min: number): string {
  const t = Math.round(min);
  return `${Math.floor(t / 60)}h ${pad(t % 60)}m`;
}

export function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

export const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
export const avg = (xs: number[]): number => (xs.length ? sum(xs) / xs.length : 0);

export function stdDev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = avg(xs);
  return Math.sqrt(avg(xs.map((x) => (x - m) ** 2)));
}

/** Consecutive days with an entry, counting back from today (or yesterday if today is empty). */
export function streak(days: Set<string>, today: string = dateKey()): number {
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Islamic (Hijri) calendar date, e.g. "12 Jumada al-Thani 1448". Empty string if the browser lacks support. */
export function hijriLabel(d: Date, lang: 'uz' | 'en'): string {
  try {
    const opts = { calendar: 'islamic-umalqura', day: 'numeric', month: 'long', year: 'numeric' } as Intl.DateTimeFormatOptions;
    return new Intl.DateTimeFormat(lang === 'uz' ? 'uz' : 'en', opts).format(d);
  } catch {
    return '';
  }
}
