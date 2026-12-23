"use client";

import { ProgressMark } from "@/components/brand/logo";
import { cx } from "@/components/ui";
import { daysUpTo, formatDate } from "@/lib/dates";
import { daySummary, trackedFrom } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

/** The past seven days, any of which can be corrected. */
export function WeekStrip({ className }: { className?: string }) {
  const { data, today, selected, select } = useAppState();
  const from = trackedFrom(data, today);
  return (
    <div role="group" aria-label="Choose a day" className={cx("grid grid-cols-7", className)}>
      {daysUpTo(today, 7).map((date) => {
        const percent = date < from ? 0 : daySummary(data, date).percent;
        return (
          <button
            key={date} type="button" aria-pressed={date === selected} onClick={() => select(date)}
            aria-label={`${date === today ? "Today, " : ""}${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}, ${percent}% complete`}
            className="grid min-w-0 justify-items-center gap-1.5 rounded-xl px-1 pb-2 pt-2.5 text-[13px] text-muted transition-colors hover:bg-sunken aria-pressed:bg-accent-soft aria-pressed:text-ink sm:px-2.5"
          >
            <ProgressMark percent={percent} className="w-7" />
            <span>{date === today ? "Today" : formatDate(date, { weekday: "short" })}</span>
          </button>
        );
      })}
    </div>
  );
}
