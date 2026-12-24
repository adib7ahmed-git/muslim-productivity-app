"use client";

import { useState } from "react";
import { PrayerTimesSheet } from "@/components/prayer-times/prayer-times-sheet";
import { Switch } from "@/components/ui";
import { clock, duration, elsewhere, METHODS } from "@/lib/prayer-times";
import { PRAYERS } from "@/lib/progress";
import { useAppState } from "@/state/app-state";
import type { usePrayerTimes } from "@/state/use-prayer-times";

type Times = ReturnType<typeof usePrayerTimes>;

/** What comes next, and how many are prayed. On an exempt day prayers stay open, for someone exempt only from fasting. */
export function PrayerHeading({ next }: Times) {
  const { selected, logFor, updateLog } = useAppState();
  const log = logFor(selected), done = PRAYERS.filter((p) => log.prayers[p]).length;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-lead">{next ? `${next.prayer} in ${duration(next.minutes)}` : "Five prayers"}</h2>
        <p className="text-support text-panel-muted">{log.exempt ? `Exempt${done ? `, ${done} prayed` : ""}` : done === PRAYERS.length ? "All five prayed" : `${done} of ${PRAYERS.length} prayed`}</p>
      </div>
      <Switch onPanel on={Boolean(log.exempt)} onChange={(exempt) => updateLog(selected, { exempt })}>Exempt day</Switch>
    </div>
  );
}

/** Where the times are for, and the way to change that. */
export function PrayerPlace({ settings, times, now, live }: Times) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="flex items-center justify-between gap-x-6 border-t border-panel-line px-5 py-1 text-support text-panel-muted sm:px-7">
      <p className="min-w-0 py-2">
        {!settings ? "See today's prayer times, wherever you are."
          : !times ? `The sun gives no clear times in ${settings.place.name} on this date. Please follow your local mosque.`
          : `${settings.place.name}, ${METHODS[settings.method]}. Sunrise ${clock(times.sunrise, settings.place.timeZone)}.${live && elsewhere(now, settings.place.timeZone) ? " Your device is in another time zone, and these are local times there." : ""}`}
      </p>
      <button type="button" onClick={() => setEditing(true)} className="min-h-11 shrink-0 rounded-cell font-medium text-on-panel underline-offset-4 hover:underline">{settings ? "Adjust" : "Set my city"}<span className="sr-only">{settings ? " prayer times" : " for prayer times"}</span></button>
      {editing && <PrayerTimesSheet onClose={() => setEditing(false)} />}
    </div>
  );
}
