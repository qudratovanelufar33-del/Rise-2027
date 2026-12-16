import type { Block } from '../lib/blocks';
import { hm } from '../lib/blocks';

/**
 * Pie chart of the whole day. Each planned block is a colored wedge at its
 * time of day, labeled with its name and start time. Unplanned time stays grey.
 */
export function DayPie({ blocks, nowMin, size = 360 }: { blocks: Block[]; nowMin: number; size?: number }) {
  const c = size / 2;
  const R = size * 0.3;
  const LR = size * 0.4;
  const ang = (m: number) => (m / 1440) * 2 * Math.PI - Math.PI / 2;
  const pt = (m: number, rad: number): [number, number] => [c + rad * Math.cos(ang(m)), c + rad * Math.sin(ang(m))];

  const wedge = (a: number, b: number) => {
    const [x1, y1] = pt(a, R);
    const [x2, y2] = pt(b, R);
    const large = (b - a) / 1440 > 0.5 ? 1 : 0;
    return `M ${c} ${c} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
  };

  // Each block may cross midnight; split it into the parts on either side.
  const parts = blocks.flatMap((b) => {
    const segs: [number, number][] = b.end > 1440 ? [[b.start, 1440], [0, b.end - 1440]] : [[b.start, b.end]];
    return segs.filter(([s, e]) => e > s).map(([s, e], i) => ({ key: `${b.id}-${i}`, a: s, b: e, color: b.color }));
  });

  const [mx, my] = pt(nowMin, R + 6);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[360px]" role="img" aria-label="Day plan pie chart">
      <circle cx={c} cy={c} r={R} fill="var(--line)" />
      {parts.map((p) => (
        <path key={p.key} d={wedge(p.a, p.b)} fill={p.color} stroke="var(--card)" strokeWidth="2" />
      ))}
      {blocks.map((b) => {
        const mid = ((b.start + b.end) / 2) % 1440;
        const [lx, ly] = pt(mid, LR);
        const anchor = lx > c + 8 ? 'start' : lx < c - 8 ? 'end' : 'middle';
        const title = b.title.length > 14 ? `${b.title.slice(0, 13)}…` : b.title;
        const fs = size * 0.032;
        return (
          <text key={`l-${b.id}`} x={lx} y={ly} textAnchor={anchor} fontSize={fs} fill="var(--fg)" className="font-medium">
            {title}
            <tspan x={lx} dy={fs * 1.25} fill={b.color} fontWeight="600">
              {hm(b.start)}
            </tspan>
          </text>
        );
      })}
      <line x1={c} y1={c} x2={mx} y2={my} stroke="var(--fg)" strokeWidth="2" />
      <circle cx={c} cy={c} r="5" fill="var(--fg)" />
    </svg>
  );
}
