import type { ComponentProps, ReactNode } from "react";

export function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(" ");
}

export const fieldClass = "min-h-11 min-w-0 rounded-lg border border-field bg-surface px-3 text-base text-ink sm:text-[15px]";

/** The title of a screen, with an optional line below and controls beside it. */
export function PageHeader({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="min-w-0 max-w-full">
        <h1 className="break-words text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em]">{title}</h1>
        {children && <div className="mt-2 text-muted">{children}</div>}
      </div>
      {aside}
    </header>
  );
}

/** An open section under a hairline. Most content sits in one of these, not in a card. */
export function Section({ id, title, aside, children, className }: { id: string; title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={`${id}-title`} className={cx("border-t border-line pt-5", className)}>
      <div className="flex min-h-7 items-baseline justify-between gap-4">
        <h2 id={`${id}-title`} className="text-lg font-semibold tracking-[-0.015em]">{title}</h2>
        {aside && <div className="text-sm text-muted">{aside}</div>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The deep green surface. One on a screen at most, for what matters most there. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cx("on-panel rounded-2xl bg-panel text-on-panel", className)} {...props} />;
}

export function Button({ tone = "solid", className, ...props }: ComponentProps<"button"> & { tone?: "solid" | "quiet" | "panel" }) {
  return (
    <button
      type="button"
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-medium transition-[background-color,opacity,transform] duration-200 active:scale-[0.98] disabled:opacity-40",
        tone === "solid" && "bg-accent text-on-accent hover:opacity-90",
        tone === "quiet" && "bg-sunken text-ink hover:bg-track",
        tone === "panel" && "bg-on-panel text-panel hover:opacity-90",
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink disabled:opacity-35",
        className,
      )}
      {...props}
    />
  );
}

type SegmentedProps<T extends string> = {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="min-h-10 flex-1 whitespace-nowrap rounded-md px-3 text-[15px] font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.min(value, max)} aria-valuemin={0} aria-valuemax={max} className="h-1.5 overflow-hidden rounded-full bg-track">
      <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-settle" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** The nuqta as a checkbox: an outlined diamond that fills when done. */
export function Nuqta({ on, onPanel, className }: { on: boolean; onPanel?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cx("shrink-0 overflow-visible", className)}>
      <rect
        x="4.2" y="4.2" width="15.6" height="15.6" rx="1.5" strokeWidth="1.5"
        className={cx(
          "origin-center rotate-45 transition-colors duration-200",
          onPanel
            ? on ? "fill-gold stroke-gold" : "fill-transparent stroke-panel-muted group-hover:stroke-on-panel"
            : on ? "fill-accent stroke-accent" : "fill-transparent stroke-field group-hover:stroke-accent",
        )}
      />
      <path
        d="M8.2 12.3l2.6 2.6 5-5.4" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1}
        strokeDasharray="1 1" strokeDashoffset={on ? 0 : 1}
        className={cx("transition-[stroke-dashoffset,opacity] duration-300 ease-settle", onPanel ? "stroke-panel" : "stroke-on-accent", !on && "opacity-0")}
      />
    </svg>
  );
}

/** A full-width row that is one checkbox. */
export function CheckRow({ on, onChange, children, note }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode; note?: ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={() => onChange(!on)} className="group flex min-h-12 w-full items-center gap-3.5 rounded-lg text-left">
      <Nuqta on={on} className="size-6" />
      <span className={cx("min-w-0 flex-1 break-words transition-colors", on && "text-muted")}>{children}</span>
      {note && <span className="shrink-0 text-sm text-muted">{note}</span>}
    </button>
  );
}

/** A link beside a section's title, large enough to tap. */
export const asideLink = "-my-2 inline-flex min-h-11 items-center";

/** What a section says before there is anything in it. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-4 rounded-xl bg-sunken px-5 py-5 text-muted">
      <p className="max-w-[48ch]">{children}</p>
      {action}
    </div>
  );
}

export function UndoBar({ text, onUndo }: { text: string; onUndo: () => void }) {
  return (
    <p role="status" className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-sunken pl-4 pr-1 text-sm">
      <span className="truncate">{text}</span>
      <button type="button" onClick={onUndo} className="min-h-11 rounded-lg px-3 font-medium text-accent">Undo</button>
    </p>
  );
}

export function SourceLink({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 transition-colors hover:text-ink">
      {label}
    </a>
  );
}
