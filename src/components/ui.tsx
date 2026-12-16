import type { CSSProperties, ReactNode } from 'react';
import { Sparkles, type LucideIcon } from 'lucide-react';

/** Soft accent tint used behind icons. Uses color-mix so it follows the theme. */
const SOFT: CSSProperties = { background: 'color-mix(in srgb, var(--accent) 16%, transparent)' };

export function IconBadge({ icon: Icon, size = 16 }: { icon: LucideIcon; size?: number }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={SOFT}>
      <Icon size={size} className="text-accent" strokeWidth={2} />
    </span>
  );
}

export function Card({
  title,
  icon,
  action,
  children,
}: {
  title?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card">
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {icon && <IconBadge icon={icon} size={15} />}
            {title && (
              <h2 className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{title}</h2>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {items.map((i) => (
        <div key={i.label} className="rounded-xl border border-line p-3">
          <div className="text-lg font-semibold tabular-nums">{i.value}</div>
          <div className="mt-0.5 text-[11px] leading-tight text-muted">{i.label}</div>
        </div>
      ))}
    </div>
  );
}

/** Circular progress. Large rings show the value; small ones use a smaller label. */
export function Ring({ value, size = 120, label }: { value: number; size?: number; label?: string }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const small = size < 90;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="-rotate-90 h-full w-full">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className={`${small ? 'text-sm' : 'text-2xl'} font-semibold tabular-nums`}>{Math.round(pct)}%</div>
        {label && !small && <div className="text-[10px] uppercase tracking-widest text-muted">{label}</div>}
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
            className="w-full rounded-t-md bg-accent transition-[height] duration-500"
            style={{ height: `${Math.min(100, (i.value / top) * 100)}%`, minHeight: i.value ? 4 : 0 }}
          />
          <div className="text-[10px] text-muted">{i.label}</div>
        </div>
      ))}
    </div>
  );
}

/** Friendly placeholder for lists and sections that have no data yet. */
export function EmptyState({
  icon: Icon = Sparkles,
  title,
  text,
}: {
  icon?: LucideIcon;
  title: string;
  text?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 py-7 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={SOFT}>
        <Icon size={22} className="text-accent" strokeWidth={1.8} />
      </span>
      <div className="text-sm font-medium">{title}</div>
      {text && <div className="max-w-xs text-xs leading-relaxed text-muted">{text}</div>}
    </div>
  );
}
