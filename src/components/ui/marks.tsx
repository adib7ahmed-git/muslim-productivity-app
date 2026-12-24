import type { ReactNode } from "react";
import { cx } from "./cx";

/** The round check on every line that can be ticked. */
export function Check({ on, className }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cx("size-6 shrink-0", className)}>
      <circle cx="12" cy="12" r="10" strokeWidth="1.5" className={cx("transition-colors duration-150", on ? "fill-accent stroke-accent" : "fill-transparent stroke-field group-hover:stroke-accent")} />
      <Tick on={on} className="stroke-on-accent" />
    </svg>
  );
}

/** The nuqta as a check. Kept for the five prayers, on the forest panel. */
export function Nuqta({ on, className }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cx("shrink-0 overflow-visible", className)}>
      <rect
        x="4.2" y="4.2" width="15.6" height="15.6" rx="2.5" strokeWidth="1.4"
        className={cx("origin-center rotate-45 transition-colors duration-200", on ? "fill-gold stroke-gold" : "fill-panel stroke-panel-muted group-hover:stroke-on-panel")}
      />
      <Tick on={on} className="stroke-panel" />
    </svg>
  );
}

function Tick({ on, className }: { on: boolean; className: string }) {
  return (
    <path
      d="M7.8 12.3l2.8 2.8 5.5-6" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" pathLength={1}
      strokeDasharray="1 1" strokeDashoffset={on ? 0 : 1}
      className={cx("transition-[stroke-dashoffset,opacity] duration-200 ease-settle", className, !on && "opacity-0")}
    />
  );
}

/** A line in a group that is one checkbox. */
export function CheckRow({ on, onChange, children, note }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode; note?: ReactNode }) {
  return (
    <button
      type="button" role="checkbox" aria-checked={on} onClick={() => onChange(!on)}
      className="group flex min-h-row w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2 sm:px-5"
    >
      <Check on={on} />
      <span className={cx("min-w-0 flex-1 break-words transition-colors", on && "text-muted")}>{children}</span>
      {note && <span className="shrink-0 text-support tabular-nums text-muted">{note}</span>}
    </button>
  );
}

export function ProgressBar({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
  const percent = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.min(value, max)} aria-valuemin={0} aria-valuemax={max} className={cx("h-1.5 overflow-hidden rounded-full bg-track", className)}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-settle" style={{ width: `${percent}%` }} />
    </div>
  );
}

const R = 21;
/** Progress through something that can be finished. The thing itself goes in the middle. */
export function Ring({ percent, onPanel, children, className, stroke = 4 }: { percent: number; onPanel?: boolean; children?: ReactNode; className?: string; stroke?: number }) {
  return (
    <span className={cx("relative grid shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 48 48" fill="none" aria-hidden className="absolute inset-0 size-full -rotate-90">
        <circle cx="24" cy="24" r={R} strokeWidth={stroke} className={onPanel ? "stroke-panel-line" : "stroke-track"} />
        <circle
          cx="24" cy="24" r={R} strokeWidth={stroke} strokeLinecap="round" pathLength={100} strokeDasharray="100 100" strokeDashoffset={100 - Math.min(percent, 100)}
          className={cx("transition-[stroke-dashoffset,stroke] duration-500 ease-settle", percent >= 100 ? "stroke-gold" : onPanel ? "stroke-on-panel" : "stroke-accent", percent <= 0 && "opacity-0")}
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

/** A small gold diamond: this is complete. */
export function Dot({ className }: { className?: string }) {
  return <span aria-hidden className={cx("block size-1.5 rotate-45 rounded-[1px] bg-gold", className)} />;
}
