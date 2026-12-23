"use client";

import { Ring } from "@/components/ui";
import { addDays, formatDate } from "@/lib/dates";
import { dayProgress } from "@/lib/progress";
import { useAppState } from "@/state/app-state";

/** The past seven days, any of which can be corrected. */
export function DayStrip() {
  const { today, selected, select, logFor, ramadanDayOf, quranTarget } = useAppState();
  return (
    <div role="group" aria-label="Choose a day" className="grid grid-cols-7 gap-1 sm:gap-2">
      {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((date) => {
        const { percent } = dayProgress(logFor(date), quranTarget, ramadanDayOf(date) !== null);
        return (
          <button
            key={date} type="button" aria-pressed={date === selected} onClick={() => select(date)}
            aria-label={`${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}, ${percent}% complete`}
            className="grid justify-items-center gap-1.5 rounded-xl py-2 text-[13px] text-muted transition-colors hover:bg-sunken aria-pressed:bg-raised aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-sm"
          >
            {date === today ? "Today" : formatDate(date, { weekday: "short" })}
            <Ring percent={percent} size={36} stroke={3}>
              <span className="text-[13px] text-ink">{formatDate(date, { day: "numeric" })}</span>
            </Ring>
          </button>
        );
      })}
    </div>
  );
}
