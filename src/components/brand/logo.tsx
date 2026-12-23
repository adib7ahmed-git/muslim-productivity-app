import { cx } from "@/components/ui";

/**
 * The NIYYAH symbol: the letter noon, drawn as one rising stroke, with a nuqta
 * (the diamond pen-dot that sets proportion in Arabic calligraphy) for intention.
 * scripts/make-icons.mjs draws the app icons from the same two paths.
 */
export const BOWL = "M54 12V32A22 22 0 0 1 10 32";
export const NUQTA = "M31 16L39 24L31 32L23 24Z";

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="4 8 56 52" fill="none" aria-hidden className={className}>
      <path d={BOWL} stroke="currentColor" strokeWidth="9" />
      <path d={NUQTA} className="fill-gold" />
    </svg>
  );
}

// Every letter is built from the bowl's curve. Offsets are the letters' left edges.
const LETTERS: [number, string][] = [
  [6, "M0 64V26A20 20 0 0 1 40 26V64M0 0V32"],
  [72, "M0 0V64"],
  [98, "M0 0V38A20 20 0 0 0 40 38M40 0V68A20 20 0 0 1 20 88H8"],
  [164, "M0 0V38A20 20 0 0 0 40 38M40 0V68A20 20 0 0 1 20 88H8"],
  [230, "M40 26A20 20 0 0 0 0 26V38A20 20 0 0 0 40 38M40 0V64"],
  [296, "M0 -28V64M0 26A20 20 0 0 1 40 26V64"],
];

export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 342 130" fill="none" role="img" aria-label="NIYYAH" className={className}>
      {LETTERS.map(([x, d]) => (
        <path key={x} d={d} transform={`translate(${x} 34)`} stroke="currentColor" strokeWidth="12" />
      ))}
      <path d="M72 3L82 13L72 23L62 13Z" className="fill-gold" />
    </svg>
  );
}

/**
 * Progress drawn as the symbol: the bowl fills in the direction the letter is
 * written, and the nuqta turns gold once everything is complete.
 */
export function ProgressMark({ percent, dot = percent >= 100, onPanel, className }: {
  percent: number;
  dot?: boolean;
  onPanel?: boolean;
  className?: string;
}) {
  const track = onPanel ? "stroke-panel-line" : "stroke-track";
  return (
    <svg viewBox="4 8 56 52" fill="none" aria-hidden className={className}>
      <path d={BOWL} strokeWidth="9" className={track} />
      <path
        d={BOWL} strokeWidth="9" pathLength={100} strokeDasharray="100 100" strokeDashoffset={100 - Math.min(percent, 100)}
        className={cx("transition-[stroke-dashoffset] duration-700 ease-settle", onPanel ? "stroke-on-panel" : "stroke-accent", percent <= 0 && "opacity-0")}
      />
      <path
        key={String(dot)} d={NUQTA}
        className={cx("origin-center [transform-box:fill-box]", dot ? "animate-settle fill-gold" : onPanel ? "fill-panel-line" : "fill-track")}
      />
    </svg>
  );
}
