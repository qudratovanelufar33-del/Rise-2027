import { COLLECTIONS, DEFAULT_SETTINGS, LEGACY_HABITS, type Backup, type Collection, type RecordRow, type Settings, type Value } from './types';

/**
 * All data lives in the browser's IndexedDB on this device. Nothing is sent
 * to a server. Every write fires CHANGE_EVENT so open screens refresh.
 */

const DB_NAME = 'rise-2027';
const DB_VERSION = 1;
export const CHANGE_EVENT = 'rise:change';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not available in this browser.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error('Could not open the local database.'));
      };
    });
  }
  return dbPromise;
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function finish(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

function notify(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function listRecords(): Promise<RecordRow[]> {
  const db = await openDb();
  const store = db.transaction('records', 'readonly').objectStore('records');
  const rows = await request<RecordRow[]>(store.getAll());
  return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export async function saveRecord(row: RecordRow): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('records', 'readwrite');
  tx.objectStore('records').put(row);
  await finish(tx);
  notify();
}

export async function createRecord(collection: Collection, date: string, data: Record<string, Value>): Promise<void> {
  const now = new Date().toISOString();
  await saveRecord({ id: newId(), collection, date, createdAt: now, updatedAt: now, data });
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('records', 'readwrite');
  tx.objectStore('records').delete(id);
  await finish(tx);
  notify();
}

/** Done-flags keyed by name (prayers, habits): existing record = done, no record = not done. */
export async function toggleKeyed(collection: Collection, date: string, name: string, existing?: RecordRow): Promise<void> {
  if (existing) return deleteRecord(existing.id);
  return createRecord(collection, date, { name, done: true });
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export async function getSettings(): Promise<Settings> {
  const db = await openDb();
  const store = db.transaction('settings', 'readonly').objectStore('settings');
  const stored = await request<Partial<Settings> | undefined>(store.get('app'));
  const merged = { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
  // Switch the old starter habits to the 2027 list, only when the list was never changed.
  if (stored?.habits && sameList(stored.habits, LEGACY_HABITS)) merged.habits = DEFAULT_SETTINGS.habits;
  return merged;
}

export async function saveSettings(s: Settings): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').put(s, 'app');
  await finish(tx);
  notify();
}

// ---- Backup / restore --------------------------------------------------------

export async function exportBackup(): Promise<string> {
  const [settings, records] = await Promise.all([getSettings(), listRecords()]);
  const backup: Backup = { app: 'RISE 2027', version: 1, exportedAt: new Date().toISOString(), settings, records };
  return JSON.stringify(backup, null, 2);
}

function validateRecord(x: unknown, i: number): RecordRow {
  const r = x as Record<string, unknown> | null;
  if (!r || typeof r !== 'object') throw new Error(`Record ${i + 1} is malformed.`);
  if (typeof r.id !== 'string' || !r.id) throw new Error(`Record ${i + 1} has no id.`);
  if (!(COLLECTIONS as readonly string[]).includes(String(r.collection))) {
    throw new Error(`Record ${i + 1} has an unknown collection "${String(r.collection)}".`);
  }
  if (typeof r.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) {
    throw new Error(`Record ${i + 1} has an invalid date.`);
  }
  if (!r.data || typeof r.data !== 'object' || Array.isArray(r.data)) {
    throw new Error(`Record ${i + 1} has no data object.`);
  }
  const data: Record<string, Value> = {};
  for (const [k, v] of Object.entries(r.data as Record<string, unknown>)) {
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') data[k] = v;
  }
  const now = new Date().toISOString();
  return {
    id: r.id,
    collection: r.collection as Collection,
    date: r.date,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : now,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : now,
    data,
  };
}

/** Parses and validates a backup file. Throws a readable Error if it is not a valid RISE 2027 backup. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const o = raw as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.app !== 'RISE 2027' || o.version !== 1) {
    throw new Error('This is not a RISE 2027 backup (version 1).');
  }
  if (!Array.isArray(o.records)) throw new Error('The backup has no records list.');
  const records = o.records.map(validateRecord);
  const settings = { ...DEFAULT_SETTINGS, ...((o.settings as Partial<Settings>) ?? {}) };
  return { app: 'RISE 2027', version: 1, exportedAt: String(o.exportedAt ?? ''), settings, records };
}

/** Replaces ALL records and settings with the backup contents, atomically. */
export async function restoreBackup(b: Backup): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['records', 'settings'], 'readwrite');
  const records = tx.objectStore('records');
  records.clear();
  for (const r of b.records) records.put(r);
  tx.objectStore('settings').put(b.settings, 'app');
  await finish(tx);
  notify();
}
