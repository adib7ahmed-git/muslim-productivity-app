"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { BriefingSheet } from "@/components/briefing/briefing-sheet";
import { CircleLine } from "@/components/circles/circle-line";
import { DailyGoals } from "@/components/goals/daily-goals";
import { QuranSection } from "@/components/quran/quran-section";
import { FastControls } from "@/components/ramadan/fast-controls";
import { SETTINGS } from "@/components/shell/nav";
import { Button, cx, Group, inset, Notice, Section, textAction } from "@/components/ui";
import { addDays, formatDate, hijriDate } from "@/lib/dates";
import { daySummary, trackedFrom } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { usePrayerTimes } from "@/state/use-prayer-times";
import { DayHeader } from "./day-header";
import { PracticeList } from "./practice-list";
import { StillToDo } from "./still-to-do";
import { Intention, TodayPanel } from "./today-panel";

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 4 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** One screen for now: the intention, the next prayer, and a few things that are left. Everything else is one press away. */
export function TodayScreen() {
  const { name, today, selected, data, ramadanDayOf, hijriOffset } = useAppState();
  const [whole, setWhole] = useState(false);
  const [reading, setReading] = useState(false);
  const prayerTimes = usePrayerTimes();
  const { now, times, live } = prayerTimes;
  const isToday = selected === today;
  const ramadanDay = ramadanDayOf(selected);
  // The Hijri day begins at Maghrib.
  const evening = live && times && now >= times.Maghrib;
  const hijri = `${hijriDate(evening ? addDays(selected, 1) : selected, hijriOffset)}${evening ? ", since Maghrib" : ""}`;
  const { done, total } = daySummary(data, selected);

  return (
    <div className="mx-auto max-w-2xl">
      <DayHeader
        title={!isToday ? formatDate(selected, { weekday: "long" }) : name.trim() ? `${greeting(now)}, ${name.trim()}` : greeting(now)} also={hijri}
        aside={
          <Link href={SETTINGS.href} aria-label={SETTINGS.label} className="-mr-2.5 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink md:hidden">
            <SETTINGS.icon size={22} strokeWidth={1.8} aria-hidden />
          </Link>
        }
      />
      <Intention key={`intention-${selected}`} />
      <LastNight {...prayerTimes} />
      <TodayPanel key={selected} {...prayerTimes} />

      <div className="mt-section grid grid-cols-1 gap-section">
        {ramadanDay && (
          <Section id="fast" title="Fast and Taraweeh" aside={<Link href="/ramadan" className={textAction}>Day {ramadanDay} of Ramadan</Link>}>
            <Group className={cx(inset, "py-4")}><FastControls date={selected} /></Group>
          </Section>
        )}
        {/* A day that has passed is opened to correct it, so all of it is there. */}
        {isToday && !whole ? <StillToDo showAll={() => setWhole(true)} /> : (
          <>
            <DailyGoals key={selected} date={selected} title={isToday ? "Goals for today" : "Goals"} />
            <QuranSection key={`quran-${selected}`} />
            <PracticeList />
            <p className="flex items-center justify-between gap-6 text-support text-muted">
              <span>{done} of {total} done</span>
              {isToday && <button type="button" aria-expanded onClick={() => setWhole(false)} className={textAction}>Show less</button>}
            </p>
          </>
        )}
        {isToday && (
          <div className="-mt-2">
            <CircleLine />
            <button type="button" aria-haspopup="dialog" onClick={() => setReading(true)} className="flex min-h-13 w-full items-center justify-between gap-4 border-t border-line text-left font-medium transition-colors hover:text-accent">
              Daily briefing <ChevronRight size={18} aria-hidden className="text-muted" />
            </button>
          </div>
        )}
      </div>
      {reading && <BriefingSheet onClose={() => setReading(false)} />}
    </div>
  );
}

/** Between midnight and Fajr the calendar has moved on, but last night's Isha belongs to the day before. */
function LastNight({ live, times, now }: ReturnType<typeof usePrayerTimes>) {
  const { data, today, logFor, updateLog } = useAppState();
  const yesterday = addDays(today, -1), log = logFor(yesterday);
  if (!live || !times || now >= times.Fajr || yesterday < trackedFrom(data, today) || log.prayers.Isha || log.exempt) return null;
  const night = formatDate(yesterday, { weekday: "long" });
  return (
    <Notice className="mt-5" action={<Button tone="quiet" className="bg-raised" onClick={() => updateLog(yesterday, (l) => ({ prayers: { ...l.prayers, Isha: true } }))}>Record Isha</Button>}>
      It is still {night} night until Fajr. Isha tonight counts for {night}.
    </Notice>
  );
}
