"use client";

import Link from "next/link";
import { Insights } from "@/components/briefing/insights";
import { DailyReflection } from "@/components/briefing/reflection";
import { DailyGoals } from "@/components/goals/daily-goals";
import { QuranSection } from "@/components/quran/quran-section";
import { FastControls } from "@/components/ramadan/fast-controls";
import { Button, Columns, cx, Group, inset, Notice, PageHeader, Section, textAction } from "@/components/ui";
import { opening } from "@/lib/briefing";
import { addDays, daysBetween, formatDate, hijriDate, longDate } from "@/lib/dates";
import { trackedFrom } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { usePrayerTimes } from "@/state/use-prayer-times";
import { PracticeList } from "./practice-list";
import { TodayPanel } from "./today-panel";
import { WeekStrip } from "./week-strip";

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 4 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** The day: its intention and prayers first, then what is planned, then what the week says. */
export function TodayScreen() {
  const { name, today, selected, select, ramadan, ramadanDayOf, hijriOffset } = useAppState();
  const prayerTimes = usePrayerTimes();
  const { now, times, live } = prayerTimes;
  const isToday = selected === today;
  const ramadanDay = ramadanDayOf(selected);
  const untilRamadan = daysBetween(today, ramadan.start);
  // The Hijri day begins at Maghrib.
  const evening = live && times && now >= times.Maghrib;
  const hijri = `${hijriDate(evening ? addDays(selected, 1) : selected, hijriOffset)}${evening ? ", since Maghrib" : ""}`;

  return (
    <>
      <PageHeader
        title={isToday ? (name.trim() ? `${greeting(now)}, ${name.trim()}` : greeting(now)) : longDate(selected)}
        aside={<WeekStrip className="w-full @3xl:w-auto" />}
      >
        <p>{isToday && `${longDate(selected)}, `}{hijri}</p>
      </PageHeader>

      <LastNight {...prayerTimes} />
      <TodayPanel key={selected} {...prayerTimes} />

      <Columns
        className="mt-6 md:mt-8"
        main={<>
          {isToday && <Briefing />}
          <DailyGoals key={selected} date={selected} title={isToday ? "Goals for today" : "Goals"} />
          <PracticeList />
        </>}
        side={<>
          {ramadanDay && (
            <Section id="fast" title="Fast and Taraweeh" aside={<Link href="/ramadan" className={textAction}>Day {ramadanDay} of Ramadan</Link>}>
              <Group className={cx(inset, "py-4")}><FastControls date={selected} /></Group>
            </Section>
          )}
          <QuranSection key={`quran-${selected}`} />
          {isToday && <Insights />}
        </>}
      />

      {isToday && <DailyReflection date={today} />}

      <p className="mt-8 text-support">
        {!isToday
          ? <button type="button" onClick={() => select(today)} className={textAction}>Back to today</button>
          : untilRamadan > 0 && <Link href="/ramadan" className={textAction}>Ramadan is expected in {untilRamadan} {untilRamadan === 1 ? "day" : "days"}</Link>}
      </p>
    </>
  );
}

/** The day in a sentence or two, written from what is recorded. */
function Briefing() {
  const { data, today } = useAppState();
  return (
    <p id="briefing" className="max-w-[56ch] text-pretty text-lead font-normal text-muted">
      {opening(data, today).map((sentence, i) => (
        <span key={i}>{i > 0 && " "}{sentence.map((w, j) => (w.strong ? <strong key={j} className="break-words font-medium text-ink">{w.text}</strong> : w.text))}</span>
      ))}
    </p>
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
