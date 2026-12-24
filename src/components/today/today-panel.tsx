"use client";

import { PrayerHeading, PrayerPlace } from "@/components/salah/prayer-panel";
import { PrayerRow } from "@/components/salah/prayer-row";
import { Panel, Ring } from "@/components/ui";
import { daySummary } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import type { usePrayerTimes } from "@/state/use-prayer-times";

/** Everything begins with intention: the line for the day, how it is going, and the five prayers. */
export function TodayPanel(prayer: ReturnType<typeof usePrayerTimes>) {
  const { data, selected, logFor, updateLog } = useAppState();
  const { done, total, percent } = daySummary(data, selected);
  const { intention = "" } = logFor(selected);

  return (
    <Panel aria-label="The day" className="mt-5 md:mt-6">
      <div className="flex items-start justify-between gap-5 px-5 pb-5 pt-5 sm:px-7 sm:pt-6">
        <label className="block min-w-0 flex-1">
          <span className="text-support text-panel-muted">My intention</span>
          <textarea
            id="intention" rows={1} maxLength={140} value={intention} placeholder="Write one line for the day" enterKeyHint="done"
            onChange={(e) => updateLog(selected, { intention: e.target.value.replace(/\n/g, " ") })}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            className="-mx-2 mt-0.5 block w-[calc(100%+1rem)] max-w-[34rem] resize-none rounded-cell bg-transparent px-2 py-1 text-[1.375rem] font-medium leading-snug tracking-[-0.02em] transition-colors [field-sizing:content] placeholder:text-panel-muted hover:bg-panel-fill focus:bg-panel-fill sm:text-[1.625rem]"
          />
        </label>
        <div role="status" aria-label={`${done} of ${total} complete`} className="grid shrink-0 justify-items-center gap-1.5">
          <Ring percent={percent} onPanel className="size-16 sm:size-19"><span className="text-body font-semibold tracking-tight sm:text-heading">{percent}%</span></Ring>
          <span className="text-meta text-panel-muted">{percent === 100 ? "Alhamdulillah" : `${done} of ${total} done`}</span>
        </div>
      </div>
      <div className="border-t border-panel-line px-5 pb-3 pt-4 sm:px-7">
        <PrayerHeading {...prayer} />
        <PrayerRow {...prayer} className="mt-4" />
      </div>
      <PrayerPlace {...prayer} />
    </Panel>
  );
}
