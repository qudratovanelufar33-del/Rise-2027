import type { ReactNode } from 'react';

/** Day progress ring: red for the part of the day that has passed, green for the rest. */
export function DayProgress({ nowMin, size = 232, children }: { nowMin: number; size?: number; children?: ReactNode }) {
  const r = 84;
  const C = 2 * Math.PI * r;
  const passed = Math.max(0, Math.min(1, nowMin / 1440));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle cx="100" cy="100" r={r} fill="none" stroke="#22c55e" strokeWidth="16" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke="#ef4444"
          strokeWidth="16"
          strokeDasharray={`${passed * C} ${C}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
