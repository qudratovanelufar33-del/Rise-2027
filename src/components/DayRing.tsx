import type { ReactNode } from 'react';
import type { Block } from '../lib/blocks';

/**
 * 24-hour day diagram. Each block is drawn as a colored arc at its time of day,
 * and a marker shows the current moment. Blocks that cross midnight are split.
 */
export function DayRing({
  blocks,
  nowMin,
  size = 230,
  children,
}: {
  blocks: Block[];
  nowMin: number;
  size?: number;
  children?: ReactNode;
}) {
  const r = 84;
  const C = 2 * Math.PI * r;

  const arcs: { key: string; start: number; len: number; color: string }[] = [];
  for (const b of blocks) {
    const parts: [number, number][] = b.end > 1440 ? [[b.start, 1440], [0, b.end - 1440]] : [[b.start, b.end]];
    parts.forEach(([s, e], i) => {
      if (e > s) arcs.push({ key: `${b.id}-${i}`, start: s, len: e - s, color: b.color });
    });
  }

  const theta = (nowMin / 1440) * 2 * Math.PI;
  const mx = 100 + r * Math.cos(theta);
  const my = 100 + r * Math.sin(theta);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
        {arcs.map((a) => (
          <circle
            key={a.key}
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth="14"
            strokeLinecap="butt"
            strokeDasharray={`${(a.len / 1440) * C} ${C}`}
            strokeDashoffset={-(a.start / 1440) * C}
          />
        ))}
        <circle cx={mx} cy={my} r="7" fill="var(--fg)" stroke="var(--bg)" strokeWidth="3" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
