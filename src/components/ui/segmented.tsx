import { cx } from "./cx";

type SegmentedProps<T extends string> = {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
};

export const segmentTrack = "flex rounded-control bg-fill p-0.5";
export const segment = "grid min-h-[calc(var(--control)-0.25rem)] flex-1 place-items-center whitespace-nowrap rounded-[0.5rem] text-support font-medium transition-colors";
export const segmentOn = "bg-thumb text-ink shadow-soft";
export const segmentOff = "text-muted hover:text-ink";

/** Two to four choices, of which one holds. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cx(segmentTrack, className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={cx(segment, "px-3", o.value === value ? segmentOn : segmentOff)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** On or off. */
export function Switch({ on, onChange, children, onPanel }: { on: boolean; onChange: (on: boolean) => void; children: React.ReactNode; onPanel?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className={cx("flex min-h-11 items-center gap-2.5 rounded-cell text-support transition-colors", onPanel ? "text-panel-muted hover:text-on-panel" : "text-muted hover:text-ink")}
    >
      {children}
      <span className={cx("h-5 w-9 rounded-full p-0.5 transition-colors", on ? (onPanel ? "bg-gold" : "bg-accent") : onPanel ? "bg-panel-line" : "bg-field")}>
        <span className={cx("block size-4 rounded-full bg-[#fffefb] transition-transform", on && "translate-x-4")} />
      </span>
    </button>
  );
}
