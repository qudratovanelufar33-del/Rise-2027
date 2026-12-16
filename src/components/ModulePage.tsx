import { useMemo, useState, type FormEvent } from 'react';
import { deleteRecord, saveRecord, newId } from '../lib/db';
import { useRecords } from '../lib/hooks';
import type { Field, ModuleDef } from '../lib/modules';
import type { RecordRow } from '../lib/types';
import { dateKey, timeToMin } from '../lib/utils';
import { Plus } from 'lucide-react';
import { Card, EmptyState, Stats } from './ui';

type Vals = Record<string, string | boolean>;

function defaults(def: ModuleDef): Vals {
  const v: Vals = {};
  for (const f of def.fields) {
    if (f.type === 'checkbox') v[f.key] = Boolean(f.default);
    else v[f.key] = String(f.default ?? (f.type === 'select' ? f.options?.[0] ?? '' : ''));
  }
  return v;
}

function fromRow(def: ModuleDef, r: RecordRow): Vals {
  const v: Vals = {};
  for (const f of def.fields) {
    const x = r.data[f.key];
    v[f.key] = f.type === 'checkbox' ? x === true : x === undefined ? '' : String(x);
  }
  return v;
}

export function ModulePage({ def }: { def: ModuleDef }) {
  const all = useRecords();
  const rows = useMemo(() => all.filter((r) => r.collection === def.collection), [all, def]);

  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [date, setDate] = useState(dateKey());
  const [vals, setVals] = useState<Vals>(() => defaults(def));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setEditing(null);
    setDate(dateKey());
    setVals(defaults(def));
    setError('');
  };

  const startEdit = (r: RecordRow) => {
    setEditing(r);
    setDate(r.date);
    setVals(fromRow(def, r));
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setVal = (key: string, v: string | boolean) => setVals((prev) => ({ ...prev, [key]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Pick a valid date.');

    const data: Record<string, string | number | boolean> = {};
    for (const f of def.fields) {
      const raw = vals[f.key];
      if (f.type === 'checkbox') {
        data[f.key] = raw === true;
        continue;
      }
      const text = String(raw ?? '').trim();
      if (f.required && !text) return setError(`${f.label} is required.`);

      if (f.type === 'number' || f.numeric) {
        if (text === '') {
          data[f.key] = 0;
          continue;
        }
        const n = Number(text);
        if (!Number.isFinite(n)) return setError(`${f.label} must be a number.`);
        if ((f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
          return setError(`${f.label} must be between ${f.min} and ${f.max}.`);
        }
        data[f.key] = n;
      } else if (f.type === 'time') {
        if (text && timeToMin(text) === null) return setError(`${f.label} must be a time like 23:00.`);
        data[f.key] = text;
      } else if (f.type === 'date') {
        if (text && !/^\d{4}-\d{2}-\d{2}$/.test(text)) return setError(`${f.label} must be a valid date.`);
        data[f.key] = text;
      } else {
        data[f.key] = text;
      }
    }

    const now = new Date().toISOString();
    try {
      setBusy(true);
      await saveRecord({
        id: editing?.id ?? newId(),
        collection: def.collection,
        date,
        createdAt: editing?.createdAt ?? now,
        updatedAt: now,
        data,
      });
      reset();
    } catch (err) {
      console.error(err);
      setError('Could not save. Your browser may be blocking local storage.');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (r: RecordRow) => {
    if (!def.toggle) return;
    const key = def.toggle;
    await saveRecord({
      ...r,
      data: { ...r.data, [key]: !(r.data[key] === true) },
      updatedAt: new Date().toISOString(),
    });
  };

  const remove = async (r: RecordRow) => {
    if (!window.confirm('Delete this record? This cannot be undone.')) return;
    await deleteRecord(r.id);
    if (editing?.id === r.id) reset();
  };

  const stats = def.stats?.(rows);

  return (
    <Card
      title={def.title}
      action={
        editing ? (
          <button className="btn-ghost" onClick={reset}>
            Cancel edit
          </button>
        ) : undefined
      }
    >
      {stats && stats.length > 0 && (
        <div className="mb-4">
          <Stats items={stats} />
        </div>
      )}

      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Date
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {def.fields.map((f) => (
          <FieldInput key={f.key} f={f} value={vals[f.key] ?? ''} onChange={(v) => setVal(f.key, v)} />
        ))}
        {error && <p className="col-span-2 text-sm text-red-400">{error}</p>}
        <div className="col-span-2">
          <button className="btn" type="submit" disabled={busy}>
            {editing ? 'Update' : 'Save'}
          </button>
        </div>
      </form>

      <ul className="mt-4 divide-y divide-line">
        {rows.slice(0, 40).map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-2">
            {def.toggle && (
              <input
                type="checkbox"
                aria-label="Toggle complete"
                className="h-4 w-4 accent-green-500"
                checked={r.data[def.toggle] === true}
                onChange={() => toggle(r)}
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm">{def.titleOf(r)}</div>
              <div className="truncate text-xs text-muted">
                {r.date}
                {def.subOf ? ` · ${def.subOf(r)}` : ''}
              </div>
            </div>
            <button className="text-xs text-muted hover:text-fg" onClick={() => startEdit(r)}>
              Edit
            </button>
            <button className="text-xs text-red-400" onClick={() => remove(r)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {rows.length === 0 && (
        <EmptyState icon={Plus} title="Nothing logged yet" text="Fill in the form above to add your first entry." />
      )}
      {rows.length > 40 && <p className="mt-2 text-xs text-muted">Showing the latest 40 of {rows.length}.</p>}
    </Card>
  );
}

function FieldInput({ f, value, onChange }: { f: Field; value: string | boolean; onChange: (v: string | boolean) => void }) {
  if (f.type === 'checkbox') {
    return (
      <label className="col-span-2 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 accent-green-500"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
        {f.label}
      </label>
    );
  }

  const v = String(value);
  const wide = f.type === 'textarea' ? 'col-span-2' : '';
  const inputType = f.type === 'number' ? 'number' : f.type === 'time' ? 'time' : f.type === 'date' ? 'date' : 'text';

  return (
    <label className={`${wide} flex flex-col gap-1 text-xs text-muted`}>
      {f.label}
      {f.type === 'select' ? (
        <select className="field" value={v} onChange={(e) => onChange(e.target.value)}>
          {f.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : f.type === 'textarea' ? (
        <textarea className="field" rows={2} value={v} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          className="field"
          type={inputType}
          min={f.min}
          max={f.max}
          step={f.step ?? (f.type === 'number' ? 1 : undefined)}
          value={v}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
