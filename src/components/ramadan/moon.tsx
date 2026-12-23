/**
 * Moon phase for a day of the lunar month: a thin crescent on day 1,
 * full around day 15, and a thin crescent again at the end.
 */
export function Moon({ day, lit }: { day: number; lit: boolean }) {
  // Slightly wider than the real first and last crescents, so a kept fast is always visible.
  const phase = 0.09 + ((day - 1) / 29) * 0.82;
  const waxing = phase < 0.5;
  const c = Math.cos(phase * 2 * Math.PI);
  const rx = Math.abs(c) * 16;
  // Outer edge on the lit side, then back along the terminator.
  const outer = waxing ? 1 : 0;
  const inner = c > 0 ? 1 - outer : outer;
  return (
    <svg viewBox="0 0 36 36" className="w-full max-w-11" aria-hidden>
      <circle cx="18" cy="18" r="16" fill="var(--moon-dark)" />
      <path
        d={`M18 2A16 16 0 0 ${outer} 18 34A${rx} 16 0 0 ${inner} 18 2Z`}
        fill={lit ? "var(--accent)" : "var(--muted)"} fillOpacity={lit ? 1 : 0.35}
        className="transition-[fill,fill-opacity] duration-300"
      />
    </svg>
  );
}
