import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Card } from './ui';
import { createRecord } from '../lib/db';
import { CATEGORY_IDS } from '../lib/blocks';
import { dateKey } from '../lib/utils';

const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const EXAMPLE = `[
  {"title": "O'qish va yozuv amaliyoti (B)", "start": "14:30", "end": "15:50", "category": "O'qish"},
  {"date": "2026-12-17", "title": "Tanaffus", "start": "15:50", "end": "16:00", "category": "Dam"}
]`;

interface Item {
  date?: unknown;
  title?: unknown;
  start?: unknown;
  end?: unknown;
  category?: unknown;
  daily?: unknown;
}

/**
 * Adds many schedule blocks at once from pasted JSON. Existing blocks are kept.
 * Items without a date go to today. Nothing is sent anywhere: it writes to the local database.
 */
export function BlockImport() {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setMsg('');
    let items: Item[];
    try {
      const parsed = JSON.parse(text);
      items = Array.isArray(parsed) ? parsed : parsed.blocks;
      if (!Array.isArray(items)) throw new Error('no array');
    } catch {
      setOk(false);
      setMsg("JSON noto'g'ri. Namunaga qarang va qayta nusxalang.");
      return;
    }

    const valid: { date: string; data: Record<string, string | boolean> }[] = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const title = typeof it.title === 'string' ? it.title.trim() : '';
      const start = typeof it.start === 'string' ? it.start.trim() : '';
      const end = typeof it.end === 'string' ? it.end.trim() : '';
      const date = typeof it.date === 'string' && it.date ? it.date.trim() : dateKey();
      if (!title || !TIME.test(start) || !TIME.test(end) || !DATE.test(date)) {
        setOk(false);
        setMsg(`${i + 1}-element xato: title, start (HH:MM), end (HH:MM) va date (YYYY-MM-DD) kerak.`);
        return;
      }
      const category = typeof it.category === 'string' && CATEGORY_IDS.includes(it.category) ? it.category : 'Boshqa';
      valid.push({
        date,
        data: { title, start: pad2(start), end: pad2(end), category, daily: it.daily === true },
      });
    }

    setBusy(true);
    try {
      for (const v of valid) await createRecord('block', v.date, v.data);
      setOk(true);
      setMsg(`${valid.length} ta blok qo'shildi.`);
      setText('');
    } catch {
      setOk(false);
      setMsg("Saqlashda xato bo'ldi. Qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Matndan qo'shish" icon={FileText}>
      <p className="mb-2 text-xs text-muted">
        Jadvalni JSON ko'rinishida joylang. Har bir blok sana (date) bo'lmasa, bugunga qo'shiladi. Mavjud bloklar o'chmaydi.
      </p>
      <textarea
        className="field min-h-[140px] font-mono text-xs"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={EXAMPLE}
        spellCheck={false}
      />
      <div className="mt-2 flex items-center gap-3">
        <button className="btn" onClick={run} disabled={busy || !text.trim()}>
          {busy ? '...' : "Qo'shish"}
        </button>
        {msg && <span className={`text-xs ${ok ? 'text-accent' : 'text-red-400'}`}>{msg}</span>}
      </div>
    </Card>
  );
}

function pad2(t: string): string {
  const [h, m] = t.split(':');
  return `${h.padStart(2, '0')}:${m}`;
}
