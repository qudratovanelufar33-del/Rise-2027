import type { Collection, RecordRow, Value } from './types';
import { CATEGORY_IDS } from './blocks';
import { AREAS, WEEK_QUESTIONS, monthKey, weekKey } from './plan2027';
import { durationMin, fmtDuration, lastNDays, num, sum, avg, dateKey } from './utils';

/**
 * Declarative definitions for the generic record modules. ModulePage renders a
 * form, a list with edit/delete, and optional stats from one of these.
 */

export type FieldType = 'text' | 'number' | 'time' | 'date' | 'select' | 'textarea' | 'checkbox';

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
  /** Store a select's value as a number (e.g. ratings 1-5). */
  numeric?: boolean;
  default?: Value;
}

export interface Stat {
  label: string;
  value: string;
}

export interface ModuleDef {
  collection: Collection;
  title: string;
  fields: Field[];
  titleOf: (r: RecordRow) => string;
  subOf?: (r: RecordRow) => string;
  /** Field key flipped by the checkbox in the list (e.g. "done"). */
  toggle?: string;
  stats?: (rows: RecordRow[]) => Stat[];
}

const NUM5 = ['1', '2', '3', '4', '5'];

const within = (rows: RecordRow[], days: number) => {
  const set = new Set(lastNDays(days));
  return rows.filter((r) => set.has(r.date));
};
const today = (rows: RecordRow[]) => rows.filter((r) => r.date === dateKey());
const total = (rows: RecordRow[], key: string) => sum(rows.map((r) => num(r.data[key])));
const txt = (r: RecordRow, key: string) => String(r.data[key] ?? '');

export const SLEEP: ModuleDef = {
  collection: 'sleep',
  title: 'Log sleep',
  fields: [
    { key: 'bedtime', label: 'Bedtime', type: 'time', required: true, default: '23:00' },
    { key: 'wake', label: 'Wake-up', type: 'time', required: true, default: '07:00' },
    { key: 'quality', label: 'Sleep quality (1-5)', type: 'select', options: NUM5, numeric: true, default: 3 },
    { key: 'energy', label: 'Morning energy (1-5)', type: 'select', options: NUM5, numeric: true, default: 3 },
    { key: 'notes', label: 'Sleep diary', type: 'textarea' },
  ],
  titleOf: (r) => `${txt(r, 'bedtime')} → ${txt(r, 'wake')}`,
  subOf: (r) => {
    const d = durationMin(txt(r, 'bedtime'), txt(r, 'wake'));
    return `${d === null ? '—' : fmtDuration(d)} · quality ${num(r.data.quality)}/5 · energy ${num(r.data.energy)}/5`;
  },
};

export const WORKOUT: ModuleDef = {
  collection: 'workout',
  title: 'Workouts & rest days',
  fields: [
    {
      key: 'type',
      label: 'Type',
      type: 'select',
      options: ['Volleyball', 'Strength', 'Jump training', 'Cardio', 'Mobility', 'Rest day'],
      required: true,
    },
    { key: 'minutes', label: 'Duration (min)', type: 'number', min: 0, max: 600, default: 60 },
    { key: 'rpe', label: 'Effort (RPE 1-10)', type: 'number', min: 1, max: 10, default: 6 },
    { key: 'notes', label: 'Notes / recovery', type: 'textarea' },
  ],
  titleOf: (r) => txt(r, 'type'),
  subOf: (r) => `${num(r.data.minutes)} min · RPE ${num(r.data.rpe)}`,
  stats: (rows) => {
    const w = within(rows, 7);
    const train = w.filter((r) => r.data.type !== 'Rest day');
    return [
      { label: 'Sessions · 7 days', value: String(train.length) },
      { label: 'Minutes · 7 days', value: String(total(train, 'minutes')) },
      { label: 'Rest days · 7 days', value: String(w.length - train.length) },
      { label: 'Total logged', value: String(rows.length) },
    ];
  },
};

export const JUMP: ModuleDef = {
  collection: 'jump',
  title: 'Jump training',
  fields: [
    { key: 'reps', label: 'Jumps (total reps)', type: 'number', min: 0, max: 5000, default: 50 },
    { key: 'notes', label: 'Notes', type: 'text' },
  ],
  titleOf: (r) => `${num(r.data.reps)} jumps`,
  subOf: (r) => txt(r, 'notes'),
  stats: (rows) => [
    { label: 'Jumps · 7 days', value: String(total(within(rows, 7), 'reps')) },
    { label: 'Best session', value: String(Math.max(0, ...rows.map((r) => num(r.data.reps)))) },
  ],
};

export const WEIGHT: ModuleDef = {
  collection: 'weight',
  title: 'Body weight',
  fields: [
    { key: 'kg', label: 'Weight (kg)', type: 'number', min: 20, max: 300, step: 0.1, required: true },
    { key: 'notes', label: 'Notes', type: 'text' },
  ],
  titleOf: (r) => `${num(r.data.kg)} kg`,
  subOf: (r) => txt(r, 'notes'),
  stats: (rows) => [
    { label: 'Latest', value: rows[0] ? `${num(rows[0].data.kg)} kg` : '—' },
    { label: 'Entries', value: String(rows.length) },
  ],
};

export const SESSION: ModuleDef = {
  collection: 'session',
  title: 'Study sessions',
  fields: [
    {
      key: 'subject',
      label: 'Subject',
      type: 'select',
      options: ['English', 'German', 'IELTS', 'CEFR prep', 'Russian', 'Arabic', 'University', 'Other'],
      required: true,
    },
    { key: 'minutes', label: 'Minutes', type: 'number', min: 1, max: 600, default: 45, required: true },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  titleOf: (r) => txt(r, 'subject'),
  subOf: (r) => `${num(r.data.minutes)} min`,
  stats: (rows) => [
    { label: 'Today', value: `${total(today(rows), 'minutes')} min` },
    { label: 'Last 7 days', value: `${total(within(rows, 7), 'minutes')} min` },
  ],
};

export const TASK: ModuleDef = {
  collection: 'task',
  title: 'University tasks',
  fields: [
    { key: 'title', label: 'Task', type: 'text', required: true },
    { key: 'due', label: 'Due date', type: 'date' },
    { key: 'done', label: 'Completed', type: 'checkbox' },
  ],
  titleOf: (r) => txt(r, 'title'),
  subOf: (r) => `${r.data.done ? 'Done' : 'Open'}${txt(r, 'due') ? ` · due ${txt(r, 'due')}` : ''}`,
  toggle: 'done',
  stats: (rows) => [{ label: 'Open tasks', value: String(rows.filter((r) => r.data.done !== true).length) }],
};

export const VOCAB: ModuleDef = {
  collection: 'vocab',
  title: 'Vocabulary',
  fields: [
    { key: 'word', label: 'Word', type: 'text', required: true },
    { key: 'meaning', label: 'Meaning', type: 'text' },
    { key: 'language', label: 'Language', type: 'select', options: ['English', 'German', 'Russian', 'Arabic'] },
    { key: 'learned', label: 'Learned', type: 'checkbox' },
  ],
  titleOf: (r) => txt(r, 'word'),
  subOf: (r) => `${txt(r, 'language')} · ${txt(r, 'meaning')}`,
  toggle: 'learned',
  stats: (rows) => {
    const learned = rows.filter((r) => r.data.learned === true).length;
    return [
      { label: 'Learned', value: String(learned) },
      { label: 'Total words', value: String(rows.length) },
    ];
  },
};

export const BOOK: ModuleDef = {
  collection: 'book',
  title: 'Reading log',
  fields: [
    { key: 'title', label: 'Book', type: 'text', required: true },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: ['Currently reading', 'Completed', 'Planned'],
    },
    { key: 'pagesRead', label: 'Pages read', type: 'number', min: 0, max: 2000, default: 20 },
    { key: 'minutes', label: 'Reading time (min)', type: 'number', min: 0, max: 600, default: 30 },
    { key: 'notes', label: 'Book notes', type: 'textarea' },
  ],
  titleOf: (r) => txt(r, 'title'),
  subOf: (r) => `${num(r.data.pagesRead)} pages · ${txt(r, 'status')}`,
  stats: (rows) => [
    { label: 'Pages · 7 days', value: String(total(within(rows, 7), 'pagesRead')) },
    { label: 'Completed entries', value: String(rows.filter((r) => r.data.status === 'Completed').length) },
  ],
};

export const MEAL: ModuleDef = {
  collection: 'meal',
  title: 'Meals',
  fields: [
    { key: 'meal', label: 'Meal', type: 'select', options: ['Breakfast', 'Lunch', 'Dinner', 'Snack'], required: true },
    { key: 'description', label: 'What you ate', type: 'text' },
    { key: 'protein', label: 'Protein (g)', type: 'number', min: 0, max: 300, default: 0 },
    { key: 'notes', label: 'Nutrition notes', type: 'textarea' },
  ],
  titleOf: (r) => txt(r, 'meal'),
  subOf: (r) => `${num(r.data.protein)} g protein · ${txt(r, 'description')}`,
  stats: (rows) => [{ label: 'Protein today', value: `${total(today(rows), 'protein')} g` }],
};

export const WATER: ModuleDef = {
  collection: 'water',
  title: 'Water intake',
  fields: [{ key: 'ml', label: 'Amount (ml)', type: 'number', min: 50, max: 4000, default: 250, required: true }],
  titleOf: (r) => `${num(r.data.ml)} ml`,
  stats: (rows) => [
    { label: 'Today', value: `${total(today(rows), 'ml')} ml` },
    { label: 'Daily average · 7 days', value: `${Math.round(avg(lastNDays(7).map((d) => sum(rows.filter((r) => r.date === d).map((r) => num(r.data.ml)))))) } ml` },
  ],
};

export const MOOD: ModuleDef = {
  collection: 'mood',
  title: 'Daily check-in',
  fields: [
    { key: 'mood', label: 'Mood (1-5)', type: 'select', options: NUM5, numeric: true, default: 3 },
    { key: 'energy', label: 'Energy (1-5)', type: 'select', options: NUM5, numeric: true, default: 3 },
    { key: 'stress', label: 'Stress (1-5)', type: 'select', options: NUM5, numeric: true, default: 3 },
    { key: 'gratitude', label: 'Gratitude — three things', type: 'textarea' },
    { key: 'reflection', label: 'Daily reflection', type: 'textarea' },
  ],
  titleOf: (r) => `Mood ${num(r.data.mood)}/5`,
  subOf: (r) => `Energy ${num(r.data.energy)}/5 · Stress ${num(r.data.stress)}/5`,
  stats: (rows) => {
    const w = within(rows, 7);
    return [
      { label: 'Avg mood · 7 days', value: w.length ? avg(w.map((r) => num(r.data.mood))).toFixed(1) : '—' },
      { label: 'Avg stress · 7 days', value: w.length ? avg(w.map((r) => num(r.data.stress))).toFixed(1) : '—' },
    ];
  },
};

export const GOAL: ModuleDef = {
  collection: 'goal',
  title: 'Goals',
  fields: [
    { key: 'title', label: 'Goal', type: 'text', required: true },
    { key: 'area', label: 'Area', type: 'select', options: AREAS },
    { key: 'scope', label: 'Scope', type: 'select', options: ['Yearly', 'Monthly', 'Weekly'] },
    { key: 'progress', label: 'Progress (%)', type: 'number', min: 0, max: 100, default: 0 },
    { key: 'done', label: 'Achieved', type: 'checkbox' },
  ],
  titleOf: (r) => txt(r, 'title'),
  subOf: (r) => `${txt(r, 'scope')} · ${num(r.data.progress)}%`,
  toggle: 'done',
  stats: (rows) => [
    { label: 'Open goals', value: String(rows.filter((r) => r.data.done !== true).length) },
    { label: 'Achieved', value: String(rows.filter((r) => r.data.done === true).length) },
  ],
};

export const FOCUS: ModuleDef = {
  collection: 'focus',
  title: 'Focus & phone-free periods',
  fields: [
    { key: 'kind', label: 'Type', type: 'select', options: ['Focus session', 'Phone-free period'], required: true },
    { key: 'minutes', label: 'Minutes', type: 'number', min: 1, max: 480, default: 25, required: true },
    { key: 'notes', label: 'Notes', type: 'text' },
  ],
  titleOf: (r) => txt(r, 'kind'),
  subOf: (r) => `${num(r.data.minutes)} min`,
  stats: (rows) => [{ label: 'Focus time today', value: `${total(today(rows), 'minutes')} min` }],
};

export const SCREEN: ModuleDef = {
  collection: 'screen',
  title: 'Screen-time log',
  fields: [
    { key: 'period', label: 'When', type: 'select', options: ['Morning', 'Daytime', 'Night'], required: true },
    { key: 'minutes', label: 'Minutes on phone', type: 'number', min: 0, max: 1440, default: 60, required: true },
    { key: 'app', label: 'Main app (optional)', type: 'text' },
    { key: 'notes', label: 'Notes', type: 'text' },
  ],
  titleOf: (r) => `${txt(r, 'period') || 'Daytime'} · ${num(r.data.minutes)} min${txt(r, 'app') ? ` · ${txt(r, 'app')}` : ''}`,
  subOf: (r) => txt(r, 'notes'),
  stats: (rows) => {
    const at = (p: string) => total(today(rows.filter((r) => r.data.period === p)), 'minutes');
    return [
      { label: 'Morning · today', value: `${at('Morning')} min` },
      { label: 'Night · today', value: `${at('Night')} min` },
    ];
  },
};

export const QURAN: ModuleDef = {
  collection: 'quran',
  title: 'Quran reading',
  fields: [
    { key: 'pages', label: 'Pages read', type: 'number', min: 0, max: 100, default: 1, required: true },
    { key: 'notes', label: 'Notes', type: 'text' },
  ],
  titleOf: (r) => `${num(r.data.pages)} page(s)`,
  subOf: (r) => txt(r, 'notes'),
  stats: (rows) => [{ label: 'Pages · 7 days', value: String(total(within(rows, 7), 'pages')) }],
};

export const NOTES: ModuleDef = {
  collection: 'note',
  title: 'Religious learning notes',
  fields: [
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'body', label: 'Notes', type: 'textarea' },
  ],
  titleOf: (r) => txt(r, 'title'),
  subOf: (r) => txt(r, 'body').slice(0, 80),
};

export const BLOCK: ModuleDef = {
  collection: 'block',
  title: 'Kunlik jadval',
  fields: [
    { key: 'title', label: 'Ish nomi', type: 'text', required: true },
    { key: 'start', label: 'Boshlanish', type: 'time', required: true, default: '09:00' },
    { key: 'end', label: 'Tugash', type: 'time', required: true, default: '10:00' },
    { key: 'category', label: 'Turi (rang)', type: 'select', options: CATEGORY_IDS, default: 'Boshqa' },
    { key: 'daily', label: 'Har kuni takrorlansin', type: 'checkbox' },
  ],
  titleOf: (r) => txt(r, 'title'),
  subOf: (r) =>
    `${txt(r, 'start')}–${txt(r, 'end')} · ${txt(r, 'category')}${r.data.daily === true ? ' · har kuni' : ''}`,
  stats: (rows) => [
    { label: 'Bloklar', value: String(rows.length) },
    { label: 'Har kungi', value: String(rows.filter((r) => r.data.daily === true).length) },
  ],
};

/* ---------- 2027 plan: weekly and monthly reviews ---------- */

export const WEEKLY_REVIEW: ModuleDef = {
  collection: 'review',
  title: 'Weekly review',
  fields: [
    { key: 'week', label: 'Week', type: 'text', required: true, default: weekKey(new Date()) },
    ...WEEK_QUESTIONS.map((q, i): Field => ({ key: `q${i + 1}`, label: q, type: 'textarea' })),
  ],
  titleOf: (r) => txt(r, 'week'),
  subOf: (r) => txt(r, 'q1').slice(0, 80) || 'Review saved',
};

export const MONTHLY_REVIEW: ModuleDef = {
  collection: 'monthly',
  title: 'Monthly review',
  fields: [
    { key: 'month', label: 'Month (YYYY-MM)', type: 'text', required: true, default: monthKey(new Date()) },
    { key: 'income', label: 'Income', type: 'number', min: 0, max: 1000000000, step: 1 },
    { key: 'expenses', label: 'Expenses', type: 'number', min: 0, max: 1000000000, step: 1 },
    { key: 'saved', label: 'Saved this month', type: 'number', min: 0, max: 1000000000, step: 1 },
    { key: 'lessons', label: 'Lessons learned', type: 'textarea' },
    { key: 'nextPriorities', label: "Next month's priorities", type: 'textarea' },
  ],
  titleOf: (r) => txt(r, 'month'),
  subOf: (r) => `Saved ${num(r.data.saved)} · net ${num(r.data.income) - num(r.data.expenses)}`,
};
