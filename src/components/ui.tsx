import type { ReactNode } from 'react';

export function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-xs font-medium uppercase tracking-widest text-muted">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((i) => (
        <div key={i.label} className="rounded-xl border border-line p-3">
          <div className="text-lg font-semibold tabular-nums">{i.value}</div>
          <div className="text-xs text-muted">{i.label}</div>
        </div>
      ))}
    </div>
  );
}

export function Ring({ value, size = 120, label }: { value: number; size?: number; label?: string }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="-rotate-90 h-full w-full">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-semibold tabular-nums">{Math.round(pct)}%</div>
        {label && <div className="text-[10px] uppercase tracking-widest text-muted">{label}</div>}
      </div>
    </div>
  );
}

export function Bars({ items, max, unit = '' }: { items: { label: string; value: number }[]; max?: number; unit?: string }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="flex h-36 items-end gap-2">
      {items.map((i) => (
        <div key={i.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <div className="text-[10px] tabular-nums text-muted">{i.value ? `${Math.round(i.value)}${unit}` : ''}</div>
          <div
            className="w-full rounded-t-md bg-accent"
            style={{ height: `${Math.min(100, (i.value / top) * 100)}%`, minHeight: i.value ? 4 : 0 }}
          />
          <div className="text-[10px] text-muted">{i.label}</div>
        </div>
      ))}
    </div>
  );
}
