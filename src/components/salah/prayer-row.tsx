"use client";

import { cx, Nuqta } from "@/components/ui";
import { PRAYER_ARABIC } from "@/lib/content";
import { alongDay, clock } from "@/lib/prayer-times";
import { PRAYERS, type Prayer } from "@/lib/progress";
import { useAppState } from "@/state/app-state";
import type { usePrayerTimes } from "@/state/use-prayer-times";

type Times = ReturnType<typeof usePrayerTimes>;

/** One prayer as a button: whether it is prayed, when it is, and whether it comes next. */
function usePrayers({ settings, times, next }: Times) {
  const { selected, logFor, updateLog } = useAppState();
  const log = logFor(selected);
  return PRAYERS.map((prayer) => {
    const on = Boolean(log.prayers[prayer]);
    const coming = next?.prayer === prayer && next.date === selected;
    return {
      prayer, on, coming,
      time: times && settings && (
        <span id={`time-${prayer}`} className={cx("whitespace-nowrap rounded-full px-2 py-0.5 text-support font-normal tabular-nums", coming ? "bg-on-panel font-medium text-panel" : "text-panel-muted")}>
          {coming && <span className="sr-only">Next, </span>}{clock(times[prayer], settings.place.timeZone)}
        </span>
      ),
      button: {
        type: "button" as const, "aria-pressed": on, "aria-label": prayer as string, "aria-describedby": times ? `time-${prayer}` : undefined,
        onClick: () => updateLog(selected, (l) => ({ prayers: { ...l.prayers, [prayer as Prayer]: !on } })),
      },
    };
  });
}

/** The five prayers across the day. Sits on the forest panel. */
export function PrayerRow({ className, ...prayer }: Times & { className?: string }) {
  const { times, next, now } = prayer;
  // Only today moves; another day is shown whole.
  const along = times && next ? alongDay(now, times) : 0;
  return (
    <div role="group" aria-label="Prayers" className={cx("relative -mx-3 grid grid-cols-5", className)}>
      {/* When each one is, is on the Prayer page. The line ties the prayers together as one day. */}
      <span aria-hidden className="absolute inset-x-[10%] top-7 h-px bg-panel-line">
        {along > 0 && <span className="block h-px bg-panel-muted transition-[width] duration-700 ease-settle" style={{ width: `${(along / 4) * 100}%` }} />}
      </span>
      {usePrayers(prayer).map(({ prayer, on, time, button }) => (
        <button key={prayer} {...button} className="group relative grid min-w-0 justify-items-center gap-1.5 rounded-control pb-2 pt-1.5">
          <span className="grid size-11 place-items-center transition-transform duration-150 group-active:scale-90"><Nuqta on={on} className="size-9" /></span>
          <span className="grid justify-items-center gap-0.5">
            <span className={cx("text-support transition-colors", on ? "font-medium text-on-panel" : "text-panel-muted group-hover:text-on-panel")}>{prayer}</span>
            <span className="sr-only">{time}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** The same five as a timetable, where they are the whole subject. */
export function PrayerTable(prayer: Times) {
  return (
    <div role="group" aria-label="Prayers" className="divide-y divide-panel-line border-t border-panel-line">
      {usePrayers(prayer).map(({ prayer, on, time, button }) => (
        <button key={prayer} {...button} className="group flex min-h-16 w-full items-center gap-4 px-4 text-left transition-colors hover:bg-panel-fill focus-visible:-outline-offset-2 sm:px-6">
          <span className="grid size-9 place-items-center transition-transform duration-150 group-active:scale-90"><Nuqta on={on} className="size-8" /></span>
          <span className="flex-1 text-heading">{prayer}</span>
          <span lang="ar" dir="rtl" className="font-arabic text-arabic text-panel-muted">{PRAYER_ARABIC[prayer]}</span>
          {time && <span className="-mr-2 min-w-20 text-right">{time}</span>}
        </button>
      ))}
    </div>
  );
}
