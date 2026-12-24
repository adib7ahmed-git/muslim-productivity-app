"use client";

import { Plus } from "lucide-react";
import { AddHabit } from "@/components/habits/add-habit";
import { HabitTable } from "@/components/habits/habit-table";
import { Matrix } from "@/components/progress/matrix";
import { QuranSection } from "@/components/quran/quran-section";
import { PrayerRow } from "@/components/salah/prayer-row";
import { WeekStrip } from "@/components/today/week-strip";
import { Button, Empty, PageHeader, Panel, Section } from "@/components/ui";
import { SUNNAH } from "@/lib/content";
import { daysUpTo, formatDate } from "@/lib/dates";
import { trackedFrom, tracks, worshipProgress } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { usePrayerTimes } from "@/state/use-prayer-times";
import { DhikrSection } from "./dhikr-section";

export function WorshipScreen() {
  const { data, today, selected, habits, addHabit } = useAppState();
  const prayer = usePrayerTimes();
  const { done, total, percent } = worshipProgress(data, selected);
  const active = habits.filter((h) => h.kind === "sunnah" && !h.until);
  const unused = SUNNAH.filter((p) => !active.some((h) => h.id === p.id));

  return (
    <>
      <PageHeader title="Worship" aside={<WeekStrip className="w-full sm:w-auto" />}>
        <p>
          {selected === today ? "Today" : formatDate(selected, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}: {done} of {total} complete, {percent}%
        </p>
      </PageHeader>

      <Panel aria-label="Five daily prayers" className="mt-6 pt-3 sm:mt-8"><PrayerRow settings={prayer.settings} times={prayer.times} next={prayer.next} now={prayer.now} /></Panel>

      <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <QuranSection key={`quran-${selected}`} />
        <Section id="prayer-week" title="Prayers this week">
          <Matrix tracks={tracks(data).prayers} days={daysUpTo(today, 7)} today={today} from={trackedFrom(data, today)} caption="Each prayer over the past seven days" />
        </Section>
      </div>

      <div className="mt-12"><DhikrSection key={selected} /></div>

      <Section id="sunnah" title="Sunnah habits" className="mt-12">
        {active.length === 0 && <Empty>Add one practice you would like to keep, and let it settle before adding the next.</Empty>}
        <HabitTable kind="sunnah" />
        {unused.length > 0 && (
          <ul className="mt-4 grid gap-1">
            {unused.map(({ id, title, note, source }) => (
              <li key={id} className="flex items-center justify-between gap-4 py-1.5">
                <p className="min-w-0"><span className="block">{title}</span><span className="block text-sm text-muted">{note} · {source.label}</span></p>
                <Button tone="quiet" aria-label={`Add ${title}`} onClick={() => addHabit({ id, title, kind: "sunnah" })}><Plus size={15} aria-hidden /> Add</Button>
              </li>
            ))}
          </ul>
        )}
        <AddHabit kind="sunnah" placeholder="Add your own" />
      </Section>
    </>
  );
}
