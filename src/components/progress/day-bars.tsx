"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { cx } from "@/components/ui";
import { formatDate, longDate, type DateKey } from "@/lib/dates";

type Props = {
  label: string; days: DateKey[]; from: DateKey; today: DateKey;
  value: (date: DateKey) => number; /** The value in words. */ say: (date: DateKey) => string;
  top: number; ticks: number[]; unit?: string;
};

/**
 * One number for each day. The bars are too thin to press one by one on a phone, so the whole
 * chart is one control: point at it, slide a finger along it, or use the arrow keys.
 */
export function DayBars({ label, days, from, today, value, say, top, ticks, unit = "" }: Props) {
  const [active, setActive] = useState<DateKey | null>(null);
  const shown = active && days.includes(active) ? active : today;
  // As many dates as fit in words, counted back from today.
  const every = days.length > 14 ? 7 : days.length > 7 ? 3 : 1;

  const at = days.indexOf(shown);
  const pick = (i: number) => setActive(days[Math.min(Math.max(i, 0), days.length - 1)]);
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    pick(Math.floor(((e.clientX - box.left) / box.width) * days.length));
  };
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: days.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); pick(to); }
  };
  const words = shown >= from ? say(shown) : "before you began";
  const gap = days.length > 14 ? "gap-0.5" : "gap-1.5";

  return (
    <div>
      <p aria-hidden className="mb-5 text-support text-muted">
        <span className="font-medium text-ink">{shown === today ? "Today" : longDate(shown)}</span>: {words}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2">
        <div
          role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={days.length} aria-valuenow={at + 1} aria-valuetext={`${longDate(shown)}: ${words}`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(null); }} onKeyDown={keys}
          className={cx("relative flex h-40 touch-pan-y items-stretch rounded-t-[4px] border-b border-line", gap)}
        >
          {ticks.filter((t) => t > 0).map((t) => <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${(t / top) * 100}%` }} />)}
          {days.map((date) => (
            <span key={date} className="relative flex min-w-0 flex-1 items-end justify-center">
              {date >= from && (
                <span
                  className={cx("w-full max-w-7 rounded-t-[4px] bg-accent transition-[height,opacity] duration-500 ease-settle", active && active !== date && "opacity-45")}
                  style={{ height: `max(${(value(date) / top) * 100}%, 2px)` }}
                />
              )}
            </span>
          ))}
        </div>
        <div aria-hidden className="relative min-w-8 text-meta tabular-nums text-muted">
          {ticks.map((t) => <span key={t} className="absolute left-0 translate-y-1/2 whitespace-nowrap leading-none" style={{ bottom: `${(t / top) * 100}%` }}>{t}{t > 0 && unit}</span>)}
        </div>
        <div aria-hidden className={cx("flex text-center text-meta text-muted", gap)}>
          {days.map((date, i) => (
            <span key={date} className={cx("grid min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap", date === today && "font-medium text-ink")}>
              {every === 1 ? formatDate(date, { weekday: "short" }) : (days.length - 1 - i) % every === 0 && i > 0 ? <span className="w-0 justify-self-center"><span className="inline-block -translate-x-1/2">{date === today ? "Today" : formatDate(date, { day: "numeric", month: "short" })}</span></span> : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
