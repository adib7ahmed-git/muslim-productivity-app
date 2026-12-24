"use client";

import { PrayerHeading, PrayerPlace } from "@/components/salah/prayer-panel";
import { PrayerRow } from "@/components/salah/prayer-row";
import { Panel } from "@/components/ui";
import { useAppState } from "@/state/app-state";
import type { usePrayerTimes } from "@/state/use-prayer-times";

/** Everything begins with intention: one line for the day, written straight onto the page. */
export function Intention() {
  const { selected, logFor, updateLog } = useAppState();
  const { intention = "" } = logFor(selected);
  return (
    <textarea
      id="intention" aria-label="My intention" rows={1} maxLength={140} value={intention} placeholder="What is your intention?" enterKeyHint="done"
      onChange={(e) => updateLog(selected, { intention: e.target.value.replace(/\n/g, " ") })}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      className="-mx-2 mt-4 block w-[calc(100%+1rem)] resize-none rounded-control bg-transparent px-2 py-2 text-lead transition-colors [field-sizing:content] hover:bg-fill/60 focus:bg-fill/60"
    />
  );
}

/** The next prayer, and the five to record. */
export function TodayPanel(prayer: ReturnType<typeof usePrayerTimes>) {
  return (
    <Panel aria-label="Prayers" className="mt-5">
      <div className="px-5 pb-5 pt-5 sm:px-7 sm:pt-6">
        <PrayerHeading {...prayer} />
        <PrayerRow {...prayer} className="mt-6" />
      </div>
      <PrayerPlace {...prayer} />
    </Panel>
  );
}
