"use client";

import { useLayoutEffect, useRef } from "react";
import { cx } from "./cx";

type SegmentedProps<T extends string> = {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
};

export const segment = "relative grid min-h-[calc(var(--control)-0.25rem)] flex-1 place-items-center whitespace-nowrap rounded-full text-support font-medium transition-colors";

/**
 * The drop of glass that marks the chosen part of a bar, and slides to the next one. It goes
 * first in the bar, which has to be `relative`, and finds what is chosen by itself.
 */
export function Drop({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const drop = ref.current!, bar = drop.parentElement!;
    const place = () => {
      const on = bar.querySelector<HTMLElement>("[aria-current=page], [aria-pressed=true]");
      drop.hidden = !on;
      if (!on) return;
      drop.style.width = `${on.offsetWidth}px`;
      drop.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    place();
    // It slides to another choice, but keeps up at once when the bar itself changes size.
    let width = bar.offsetWidth;
    const watch = new ResizeObserver(() => {
      if (bar.offsetWidth === width) return;
      width = bar.offsetWidth;
      drop.style.transition = "none";
      place();
      void drop.offsetWidth;
      drop.style.transition = "";
    });
    watch.observe(bar);
    return () => watch.disconnect();
  });
  return <span ref={ref} aria-hidden className={cx("absolute left-0 rounded-full transition-[transform,width] duration-400 ease-[cubic-bezier(0.3,1.3,0.5,1)]", className)} />;
}

/** Two to four choices, of which one holds. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cx("relative flex rounded-full bg-fill p-0.5", className)}>
      <Drop className="inset-y-0.5 bg-thumb shadow-soft" />
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={cx(segment, "px-3", o.value === value ? "text-ink" : "text-muted hover:text-ink")}>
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
      className={cx("group flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-cell text-support transition-colors", onPanel ? "text-panel-muted hover:text-on-panel" : "text-muted hover:text-ink")}
    >
      {children}
      <span className={cx("h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors", on ? (onPanel ? "bg-gold" : "bg-accent") : onPanel ? "bg-panel-line" : "bg-field")}>
        <span className={cx("block h-5 w-6.5 rounded-full bg-[#fffefb] shadow-soft transition-transform duration-300 ease-settle group-active:scale-x-115 group-active:scale-y-110", on && "translate-x-3.5")} />
      </span>
    </button>
  );
}
