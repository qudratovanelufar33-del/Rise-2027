import { START_HABITS } from './plan2027';

export const COLLECTIONS = [
  'sleep', 'prayer', 'dhikr', 'quran', 'note',
  'workout', 'jump', 'weight',
  'session', 'task', 'vocab',
  'book', 'meal', 'water', 'mood', 'goal',
  'focus', 'screen', 'habit', 'block', 'review', 'monthly',
] as const;

export type Collection = (typeof COLLECTIONS)[number];
export type Value = string | number | boolean;

/** One stored record. `date` is the local calendar day (YYYY-MM-DD) it belongs to. */
export interface RecordRow {
  id: string;
  collection: Collection;
  date: string;
  createdAt: string;
  updatedAt: string;
  data: Record<string, Value>;
}

export type MethodKey = 'MWL' | 'ISNA' | 'Karachi' | 'UmmAlQura';

export type Language = 'uz' | 'en';

export interface Settings {
  language: Language;
  avatar: string;
  about: string;
  goals: string;
  displayName: string;
  locationName: string;
  lat: number;
  lng: number;
  /** Hours east of UTC used to express prayer times, e.g. 5 for Tashkent. */
  utcOffset: number;
  prayerMethod: MethodKey;
  asrFactor: 1 | 2;
  prayerAdjustMin: number;
  wakeTime: string;
  bedtime: string;
  sleepTargetHours: number;
  studyTargetMin: number;
  waterTargetMl: number;
  screenLimitMin: number;
  habits: string[];
  notifications: boolean;
  theme: 'dark' | 'light' | 'system';
}

/** The four habits RISE started with. Replaced by the 2027 list when the user never changed them. */
export const LEGACY_HABITS = ['Morning exercise', 'Read 10 pages', 'No phone for the first hour', 'Evening reflection'];

export const DEFAULT_SETTINGS: Settings = {
  language: 'uz',
  avatar: '',
  about: '',
  goals: '',
  displayName: '',
  locationName: 'Tashkent, Uzbekistan',
  lat: 41.2995,
  lng: 69.2401,
  utcOffset: 5,
  prayerMethod: 'MWL',
  asrFactor: 1,
  prayerAdjustMin: 0,
  wakeTime: '07:00',
  bedtime: '23:00',
  sleepTargetHours: 8,
  studyTargetMin: 120,
  waterTargetMl: 2000,
  screenLimitMin: 120,
  habits: START_HABITS,
  notifications: false,
  theme: 'dark',
};

export interface Backup {
  app: 'RISE 2027';
  version: 1;
  exportedAt: string;
  settings: Settings;
  records: RecordRow[];
}

export type MoreId = 'profile' | 'plan' | 'schedule' | 'reading' | 'habits' | 'nutrition' | 'mind' | 'goals' | 'analytics' | 'digital' | 'settings';
export type Route = 'home' | 'sleep' | 'deen' | 'fitness' | 'study' | 'more' | MoreId;

export const MORE_ITEMS: { id: MoreId; label: string; blurb: string }[] = [
  { id: 'profile', label: 'Profile', blurb: 'Photo, about me and goals' },
  { id: 'plan', label: '2027 Plan', blurb: '12 areas, monthly plan, weekly and monthly reviews' },
  { id: 'schedule', label: 'Schedule', blurb: 'Daily plan blocks with times and colors' },
  { id: 'reading', label: 'Reading', blurb: 'Books, pages and reading time' },
  { id: 'habits', label: 'Habits', blurb: 'Daily habits and streaks' },
  { id: 'nutrition', label: 'Nutrition', blurb: 'Meals, water, protein and weight' },
  { id: 'mind', label: 'Mind & Journal', blurb: 'Mood, energy, gratitude, reflection' },
  { id: 'goals', label: 'Goals', blurb: 'Yearly, monthly and weekly goals' },
  { id: 'analytics', label: 'Analytics', blurb: 'The last seven days at a glance' },
  { id: 'digital', label: 'Digital Wellness', blurb: 'Screen time, limits and focus sessions' },
  { id: 'settings', label: 'Settings', blurb: 'Profile, prayer, targets, backup' },
];
