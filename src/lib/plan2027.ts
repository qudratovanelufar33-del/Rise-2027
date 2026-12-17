/**
 * The 2027 personal plan: twelve development areas, the monthly focus,
 * the six weekly review questions and the starter habit list.
 */

export const PLAN_YEAR = 2027;

export const AREAS: string[] = [
  'Beauty & Skincare',
  'Personal Style',
  'Speech & Communication',
  'Languages',
  'Reading & Intellectual Growth',
  'Sports & Physical Development',
  'Confidence & Personality',
  'Spiritual & Religious Development',
  'Academic & Scientific Development',
  'Financial Development',
  'Lifestyle & Happiness',
  'Future & Projects',
];

/** Index 0 is January. Every area stays active all year; this only sets the month's priority. */
export const MONTH_FOCUS: string[] = [
  'Organization, skincare and sleep',
  'Uzbek speaking and pronunciation',
  'English speaking and pronunciation',
  'Confidence and communication',
  'Fitness and physical development',
  'Beauty and personal style',
  'Reading and intellectual development',
  'German and Russian',
  'Academic and scientific development',
  'Public speaking and leadership',
  'New experiences and lifestyle',
  'Annual review and evaluation',
];

export const WEEK_QUESTIONS: string[] = [
  'What did I accomplish this week?',
  'What did I learn?',
  'What did I fail to complete?',
  'What should I improve?',
  'What made me happy?',
  'What are my priorities for next week?',
];

/** The 2027 habit list. Added to the user's list only when they press the button. */
export const START_HABITS: string[] = [
  'Morning skincare',
  'Evening skincare',
  'English practice',
  'Uzbek speaking practice',
  'Reading',
  'Physical activity',
  'Prayer',
  'Quran or religious learning',
  'Water intake',
  'Sleep schedule',
  'Daily reflection',
];

/** Reading target for 2027: 12 mandatory plus 12 optional books. */
export const READING_TARGET = 24;

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Local calendar month, e.g. "2027-03". */
export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

/** ISO week, e.g. "2027-W05". */
export function weekKey(d: Date): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${pad2(week)}`;
}
