"use client";

import { cx, Ring } from "@/components/ui";
import { daysUpTo, formatDate } from "@/lib/dates";
import { daySummary, trackedFrom } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

/** The past seven days, any of which can be opened and corrected. */
export function WeekStrip({ className }: { className?: string }) {
  const { data, today, selected, select } = useAppState();
  const from = trackedFrom(data, today);
  return (
    <div role="group" aria-label="Choose a day" className={cx("-mx-1 grid grid-cols-7", className)}>
      {daysUpTo(today, 7).map((date) => {
        const percent = date < from ? 0 : daySummary(data, date).percent;
        const on = date === selected;
        return (
          <button
            key={date} type="button" aria-pressed={on} onClick={() => select(date)}
            aria-label={`${date === today ? "Today, " : ""}${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}, ${percent}% complete`}
            className="group grid min-w-0 justify-items-center gap-1 rounded-control px-1 py-1.5 text-meta text-muted transition-colors hover:text-ink aria-pressed:text-ink @3xl:px-1.5"
          >
            <span className={cx(on && "font-medium")}>{date === today ? "Today" : formatDate(date, { weekday: "short" })}</span>
            <Ring percent={percent} stroke={3.5} className="size-10">
              <span className={cx("grid size-7 place-items-center rounded-full tabular-nums transition-colors", on ? "bg-accent font-semibold text-on-accent" : "group-hover:bg-fill")}>{Number(date.slice(8))}</span>
            </Ring>
          </button>
        );
      })}
    </div>
  );
}
