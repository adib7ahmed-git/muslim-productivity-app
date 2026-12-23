"use client";

import { useState } from "react";
import { cx } from "@/components/ui";
import { formatDate, type DateKey } from "@/lib/dates";
import { daySummary } from "@/lib/tracking";
import type { AppData } from "@/lib/types";

/** How much of each day was completed. Hover, focus or tap a bar for its numbers. */
export function DayBars({ data, days, from, today }: { data: AppData; days: DateKey[]; from: DateKey; today: DateKey }) {
  const [active, setActive] = useState<DateKey | null>(null);
  const shown = active && days.includes(active) ? active : today;
  const summary = shown >= from ? daySummary(data, shown) : null;
  const dense = days.length > 7;

  return (
    <div>
      <p aria-live="polite" className="mb-5 text-[15px] text-muted">
        <span className="font-medium text-ink">{shown === today ? "Today" : formatDate(shown, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}</span>
        {summary ? `: ${summary.done} of ${summary.total} done, ${summary.percent}%` : ": before you began"}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_2.5rem] gap-2">
        <div role="group" aria-label="Completion by day" className="relative flex h-44 items-stretch gap-[2px] border-b border-line" onPointerLeave={() => setActive(null)}>
          <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line" />
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-line" />
          {days.map((date) => {
            const percent = date < from ? null : daySummary(data, date).percent;
            return (
              <button
                key={date} type="button" onPointerEnter={() => setActive(date)} onFocus={() => setActive(date)} onClick={() => setActive(date)}
                aria-label={`${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}: ${percent === null ? "before you began" : `${percent}%`}`}
                className="group relative flex min-w-0 flex-1 items-end justify-center"
              >
                {percent !== null && (
                  <span
                    className={cx("w-full max-w-9 rounded-t-[4px] bg-accent transition-[height,opacity] duration-500 ease-settle", active && active !== date && "opacity-45")}
                    style={{ height: `max(${percent}%, 2px)` }}
                  />
                )}
              </button>
            );
          })}
        </div>
        <div aria-hidden className="relative text-[13px] text-muted">
          <span className="absolute -top-2.5">100%</span><span className="absolute top-1/2 -translate-y-1/2">50%</span><span className="absolute -bottom-2">0</span>
        </div>
        <div aria-hidden className="flex gap-[2px] text-center text-[13px] text-muted">
          {days.map((date, i) => (
            <span key={date} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">
              {!dense ? formatDate(date, { weekday: "short" }) : (days.length - 1 - i) % 7 === 0 ? <span className="inline-block -translate-x-1/4">{formatDate(date, { day: "numeric", month: "short" })}</span> : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
