import type { MethodKey } from './types';
import { pad } from './utils';

/**
 * Prayer times from solar position (NOAA sun-position approximation, standard
 * twilight angles per calculation method). Accurate to within about a minute
 * for most locations. It is NOT a substitute for an official timetable: always
 * check against your local religious authority and use "Adjust" in Settings
 * if your local timetable differs.
 */

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export const METHOD_LABELS: Record<MethodKey, string> = {
  MWL: 'Muslim World League (fajr 18°, isha 17°)',
  ISNA: 'ISNA (fajr 15°, isha 15°)',
  Karachi: 'Karachi (fajr 18°, isha 18°)',
  UmmAlQura: 'Umm al-Qura (fajr 18.5°, isha 90 min after maghrib)',
};

interface Method {
  fajr: number;
  isha?: number;
  ishaMinutes?: number;
}

const METHODS: Record<MethodKey, Method> = {
  MWL: { fajr: 18, isha: 17 },
  ISNA: { fajr: 15, isha: 15 },
  Karachi: { fajr: 18, isha: 18 },
  UmmAlQura: { fajr: 18.5, ishaMinutes: 90 },
};

export interface PrayerParams {
  date: string; // YYYY-MM-DD
  lat: number;
  lng: number;
  utcOffset: number;
  method: MethodKey;
  asrFactor: 1 | 2;
  adjustMin: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Sun declination (degrees) and equation of time (minutes) for a Julian day. */
function sunPosition(jd: number): { decl: number; eot: number } {
  const T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    Math.sin(rad(M)) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * T) +
    Math.sin(rad(3 * M)) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const appLong = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(omega));
  const seconds = 21.448 - T * (46.815 + T * (0.00059 - T * 0.001813));
  const eps0 = 23 + (26 + seconds / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(rad(omega));
  const decl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(appLong))));
  const y = Math.pow(Math.tan(rad(eps / 2)), 2);
  const L0r = rad(L0);
  const Mr = rad(M);
  const eot =
    4 *
    deg(
      y * Math.sin(2 * L0r) -
        2 * e * Math.sin(Mr) +
        4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
        0.5 * y * y * Math.sin(4 * L0r) -
        1.25 * e * e * Math.sin(2 * Mr)
    );
  return { decl, eot };
}

export function prayerTimes(p: PrayerParams): Record<PrayerName, string> {
  const [y, m, d] = p.date.split('-').map(Number);
  // Julian day at local noon of the requested date (UTC-based, good enough here).
  const jd = Date.UTC(y, m - 1, d) / 86400000 + 2440587.5 + 0.5;
  const { decl, eot } = sunPosition(jd);

  // Solar noon in hours, expressed in the configured UTC offset.
  const noon = 12 + p.utcOffset - p.lng / 15 - eot / 60;

  // Hours from solar noon to when the sun reaches the given elevation (null if it never does).
  const hourOffset = (elev: number): number | null => {
    const c =
      (Math.sin(rad(elev)) - Math.sin(rad(p.lat)) * Math.sin(rad(decl))) /
      (Math.cos(rad(p.lat)) * Math.cos(rad(decl)));
    if (c > 1 || c < -1) return null;
    return deg(Math.acos(c)) / 15;
  };

  const M = METHODS[p.method];
  const riseOff = hourOffset(-0.833);
  const fajrOff = hourOffset(-M.fajr);
  const asrElev = deg(Math.atan(1 / (p.asrFactor + Math.tan(rad(Math.abs(p.lat - decl))))));
  const asrOff = hourOffset(asrElev);

  const sunsetH = riseOff === null ? null : noon + riseOff;
  let ishaH: number | null;
  if (M.ishaMinutes !== undefined) {
    ishaH = sunsetH === null ? null : sunsetH + M.ishaMinutes / 60;
  } else {
    const off = hourOffset(-(M.isha ?? 17));
    ishaH = off === null ? null : noon + off;
  }

  const toHM = (hours: number | null): string => {
    if (hours === null) return '--:--';
    const mins = Math.round(hours * 60) + p.adjustMin;
    const norm = ((mins % 1440) + 1440) % 1440;
    return `${pad(Math.floor(norm / 60))}:${pad(norm % 60)}`;
  };

  return {
    fajr: toHM(fajrOff === null ? null : noon - fajrOff),
    sunrise: toHM(riseOff === null ? null : noon - riseOff),
    dhuhr: toHM(noon),
    asr: toHM(asrOff === null ? null : noon + asrOff),
    maghrib: toHM(sunsetH),
    isha: toHM(ishaH),
  };
}

/** The next prayer after `now`, or tomorrow's Fajr (approximated from today's time). */
export function nextPrayer(times: Record<PrayerName, string>, now: Date): { name: PrayerName; at: Date } {
  for (const name of PRAYERS) {
    const [h, mi] = times[name].split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(mi)) continue;
    const at = new Date(now);
    at.setHours(h, mi, 0, 0);
    if (at.getTime() > now.getTime()) return { name, at };
  }
  const [h, mi] = times.fajr.split(':').map(Number);
  const at = new Date(now);
  at.setDate(at.getDate() + 1);
  at.setHours(Number.isNaN(h) ? 0 : h, Number.isNaN(mi) ? 0 : mi, 0, 0);
  return { name: 'fajr', at };
}
