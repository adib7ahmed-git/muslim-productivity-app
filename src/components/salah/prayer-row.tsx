"use client";

import { cx, Nuqta } from "@/components/ui";
import { alongDay, clock, type DayTimes, type Next, type PrayerSettings } from "@/lib/prayer-times";
import { PRAYERS } from "@/lib/progress";
import { useAppState } from "@/state/app-state";

/** The five prayers of the selected day. Sits on the green panel. On an exempt day they stay open, for someone exempt only from fasting. */
export function PrayerRow({ settings, times, next, now, className }: { settings: PrayerSettings | null; times: DayTimes | null; next: Next | null; now: Date; className?: string }) {
  const { selected, logFor, updateLog } = useAppState();
  const log = logFor(selected);
  const done = PRAYERS.filter((p) => log.prayers[p]).length;
  // Only today moves; another day is shown whole.
  const along = times && next ? alongDay(now, times) : 0;

  return (
    <div role="group" aria-label="Prayers" className={className}>
      <div className="flex items-center justify-between gap-4 px-5 text-[15px] sm:px-8">
        <p className="text-panel-muted">{log.exempt ? `Exempt${done ? `, ${done} prayed` : ""}` : done === PRAYERS.length ? "All five prayed" : `${done} of ${PRAYERS.length} prayed`}</p>
        <button
          type="button" role="switch" aria-checked={Boolean(log.exempt)}
          onClick={() => updateLog(selected, { exempt: !log.exempt })}
          className="group flex min-h-11 items-center gap-2.5 rounded-lg text-panel-muted transition-colors hover:text-on-panel"
        >
          Exempt day
          <span className={cx("h-5 w-9 rounded-full p-0.5 transition-colors", log.exempt ? "bg-gold" : "bg-panel-line")}>
            <span className={cx("block size-4 rounded-full bg-on-panel transition-transform", log.exempt && "translate-x-4")} />
          </span>
        </button>
      </div>
      <div className="relative grid grid-cols-5 px-1 pb-3 sm:px-4 sm:pb-5">
        {/* The line ties the prayers together as one day. */}
        <span aria-hidden className="absolute inset-x-[10%] top-8 h-px bg-panel-line sm:top-9">
          {along > 0 && <span className="block h-px bg-panel-muted transition-[width] duration-700 ease-settle" style={{ width: `${(along / 4) * 100}%` }} />}
        </span>
        {PRAYERS.map((prayer) => {
          const on = Boolean(log.prayers[prayer]);
          const coming = next?.prayer === prayer && next.date === selected;
          return (
            <button
              key={prayer} type="button" aria-pressed={on} aria-label={prayer} aria-describedby={times ? `time-${prayer}` : undefined}
              onClick={() => updateLog(selected, (l) => ({ prayers: { ...l.prayers, [prayer]: !on } }))}
              className="group relative grid justify-items-center gap-2 rounded-xl pb-2 pt-3 text-[15px] text-panel-muted transition-opacity aria-pressed:font-medium aria-pressed:text-on-panel sm:text-base"
            >
              <span className="bg-panel px-1 transition-transform duration-200 group-active:scale-90">
                <Nuqta on={on} onPanel className="size-10 sm:size-12" />
              </span>
              <span className="grid justify-items-center gap-0.5">
                {prayer}
                {times && settings && (
                  <span id={`time-${prayer}`} className={cx("whitespace-nowrap rounded-full px-1 text-[13px] font-normal max-[350px]:px-0.5 max-[350px]:tracking-tighter sm:px-2 sm:text-sm", coming ? "bg-on-panel font-medium text-panel" : "text-panel-muted")}>
                    {coming && <span className="sr-only">Next, </span>}{clock(times[prayer], settings.place.timeZone)}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
