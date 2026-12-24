"use client";

import { useState } from "react";
import { CircleCheck, CircleOff, MapPin } from "lucide-react";
import { PrayerTimesSheet } from "@/components/prayer-times/prayer-times-sheet";
import { cx, Menu } from "@/components/ui";
import { clock, duration, elsewhere } from "@/lib/prayer-times";
import { PRAYERS } from "@/lib/progress";
import { useAppState } from "@/state/app-state";
import type { usePrayerTimes } from "@/state/use-prayer-times";

type Times = ReturnType<typeof usePrayerTimes>;

/** What comes next, how many are prayed, and what else can be changed about the day. */
export function PrayerHeading({ next, settings }: Times) {
  const { selected, logFor, updateLog } = useAppState();
  const [editing, setEditing] = useState(false);
  const log = logFor(selected), done = PRAYERS.filter((p) => log.prayers[p]).length;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-title">{next ? `${next.prayer} in ${duration(next.minutes)}` : "Five prayers"}</h2>
        {/* On an exempt day prayers stay open, for someone exempt only from fasting. */}
        <p className="mt-0.5 text-body text-panel-muted">{next && settings && `${clock(next.at, settings.place.timeZone)} · `}<span>{log.exempt ? `Exempt${done ? `, ${done} prayed` : ""}` : done === PRAYERS.length ? "All five prayed" : `${done} of ${PRAYERS.length} prayed`}</span></p>
      </div>
      <Menu
        onPanel label="Prayer options" className="-mr-2"
        items={[
          { label: log.exempt ? "Not an exempt day" : "Exempt day", icon: log.exempt ? CircleCheck : CircleOff, onSelect: () => updateLog(selected, { exempt: !log.exempt }) },
          { label: settings ? "Adjust prayer times" : "Choose my city", icon: MapPin, onSelect: () => setEditing(true) },
        ]}
      />
      {editing && <PrayerTimesSheet onClose={() => setEditing(false)} />}
    </div>
  );
}

/** Only what has to be known about the times: that there are none yet, or that they are not from here. `sunrise` adds when Fajr ends. */
export function PrayerPlace({ settings, times, now, live, sunrise }: Times & { sunrise?: boolean }) {
  const [editing, setEditing] = useState(false);
  const line = "border-t border-panel-line px-5 py-3 text-support text-panel-muted sm:px-7";
  const away = settings && live && elsewhere(now, settings.place.timeZone);
  return (
    <>
      {!settings ? (
        <div className={cx(line, "flex items-center justify-between gap-6")}>
          <p className="min-w-0">See today&apos;s prayer times.</p>
          <button type="button" onClick={() => setEditing(true)} className="-my-3 min-h-11 shrink-0 rounded-cell font-medium text-on-panel underline-offset-4 hover:underline">Set my city<span className="sr-only"> for prayer times</span></button>
        </div>
      ) : !times ? (
        <p className={line}>The sun gives no clear times in {settings.place.name} on this date. Please follow your local mosque.</p>
      ) : (away || sunrise) && (
        <p className={line}>
          {sunrise && `Sunrise ${clock(times.sunrise, settings.place.timeZone)} in ${settings.place.name}. `}
          {away && `Your device is in another time zone. These are the times in ${settings.place.name}.`}
        </p>
      )}
      {/* Outside the choices above, so that it stays open once the city is set and the method can be chosen too. */}
      {editing && <PrayerTimesSheet onClose={() => setEditing(false)} />}
    </>
  );
}
