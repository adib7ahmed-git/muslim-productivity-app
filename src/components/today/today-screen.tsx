"use client";

import Link from "next/link";
import { useState } from "react";
import { Opening } from "@/components/briefing/opening";
import { Insights } from "@/components/briefing/insights";
import { DailyReflection } from "@/components/briefing/reflection";
import { ProgressMark } from "@/components/brand/logo";
import { DailyGoals } from "@/components/goals/daily-goals";
import { Matrix } from "@/components/progress/matrix";
import { PrayerTimesDialog } from "@/components/prayer-times/prayer-times-dialog";
import { QuranSection } from "@/components/quran/quran-section";
import { FastControls } from "@/components/ramadan/fast-controls";
import { PrayerRow } from "@/components/salah/prayer-row";
import { asideLink, Button, cx, PageHeader, Panel, Section } from "@/components/ui";
import { addDays, daysBetween, daysUpTo, formatDate, hijriDate } from "@/lib/dates";
import { clock, elsewhere, METHODS } from "@/lib/prayer-times";
import { average, averageBefore, daySummary, trackedFrom, tracks } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { usePrayerTimes } from "@/state/use-prayer-times";
import { PracticeList } from "./practice-list";
import { WeekStrip } from "./week-strip";

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 4 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** The Daily Briefing: the day in words, then everything that can be done about it. */
export function TodayScreen() {
  const { data, name, today, selected, select, ramadan, ramadanDayOf, hijriOffset } = useAppState();
  const prayerTimes = usePrayerTimes();
  const { now, times, next, live, settings } = prayerTimes;
  const isToday = selected === today;
  const longDate = formatDate(selected, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  const ramadanDay = ramadanDayOf(selected);
  const untilRamadan = daysBetween(today, ramadan.start);
  const { prayers, practices } = tracks(data);
  // The Hijri day begins at Maghrib.
  const evening = live && times && now >= times.Maghrib;
  const week = daysUpTo(today, 7), { percent } = average(data, week, today), before = averageBefore(data, today, 7);

  return (
    <>
      <PageHeader
        title={isToday ? (name.trim() ? `${greeting(now)}, ${name.trim()}` : greeting(now)) : longDate}
        aside={<WeekStrip className="w-full sm:w-auto" />}
      >
        <p>{isToday && `Your daily briefing for ${longDate}, `}{hijriDate(evening ? addDays(selected, 1) : selected, hijriOffset)}{evening && ", since Maghrib"}</p>
      </PageHeader>

      {isToday && <Opening next={next} timeZone={settings?.place.timeZone} />}
      <LastNight {...prayerTimes} />
      <TodayPanel key={selected} {...prayerTimes} />
      {isToday && <div className="mt-10"><Insights /></div>}

      <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-1 content-start gap-10 max-lg:contents">
          <DailyGoals key={selected} date={selected} title={isToday ? "Goals for today" : "Goals"} />
          <Section id="week" title="Your week" className="max-lg:order-last" aside={<Link href="/progress" className={cx(asideLink, "font-medium text-accent")}>See progress</Link>}>
            {percent !== null && <p className="-mt-1 mb-4 text-muted"><span className="font-medium text-ink">{percent}%</span> on an average day{before !== null && before !== percent && `, ${before < percent ? "up" : "down"} from ${before}% the week before`}</p>}
            <Matrix tracks={practices.length > 2 ? practices : [...prayers, ...practices.slice(1)]} days={week} today={today} from={trackedFrom(data, today)} caption="Each practice over the past seven days" />
          </Section>
        </div>
        <div className="grid grid-cols-1 content-start gap-10">
          {ramadanDay && (
            <Section id="fast" title="Fast and Taraweeh" aside={<Link href="/ramadan" className={cx(asideLink, "hover:text-ink")}>Day {ramadanDay} of Ramadan</Link>}>
              <FastControls date={selected} />
            </Section>
          )}
          <QuranSection key={`quran-${selected}`} />
          <PracticeList />
        </div>
      </div>

      {isToday && <DailyReflection date={today} />}

      <p className="mt-10 text-[15px] text-muted">
        {!isToday
          ? <button type="button" onClick={() => select(today)} className="min-h-11 font-medium text-accent">Back to today</button>
          : untilRamadan > 0 && <Link href="/ramadan" className="inline-flex min-h-11 items-center underline decoration-line underline-offset-4 hover:text-ink">Ramadan is expected in {untilRamadan} {untilRamadan === 1 ? "day" : "days"}</Link>}
      </p>
    </>
  );
}

type Times = ReturnType<typeof usePrayerTimes>;

/** Between midnight and Fajr the calendar has moved on, but last night's Isha belongs to the day before. */
function LastNight({ live, times, now }: Times) {
  const { data, today, logFor, updateLog } = useAppState();
  const yesterday = addDays(today, -1), log = logFor(yesterday);
  if (!live || !times || now >= times.Fajr || yesterday < trackedFrom(data, today) || log.prayers.Isha || log.exempt) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl bg-sunken py-2 pl-5 pr-2">
      <p className="text-[15px]">It is still {formatDate(yesterday, { weekday: "long" })} night until Fajr. Isha tonight counts for {formatDate(yesterday, { weekday: "long" })}.</p>
      <Button tone="quiet" className="bg-raised" onClick={() => updateLog(yesterday, (l) => ({ prayers: { ...l.prayers, Isha: true } }))}>Record Isha</Button>
    </div>
  );
}

/** The heart of the app: what the day is for, how it is going, and the five prayers. */
function TodayPanel({ settings, times, next, now, live }: Times) {
  const { data, selected, logFor, updateLog } = useAppState();
  const { parts, done, total, percent } = daySummary(data, selected);
  const { intention = "" } = logFor(selected);
  const [editing, setEditing] = useState(false);

  return (
    <Panel aria-label="The day" className="mt-6 overflow-hidden sm:mt-8">
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 px-5 pb-6 pt-6 sm:px-8 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col justify-between gap-5 max-lg:order-last">
          <label className="block">
            <span className="text-[15px] text-panel-muted">My intention</span>
            <textarea
              id="intention" rows={1} maxLength={140} value={intention} placeholder="Write one line for the day"
              onChange={(e) => updateLog(selected, { intention: e.target.value.replace(/\n/g, " ") })}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              className="-mx-2 mt-1 block w-[calc(100%+1rem)] resize-none rounded-lg [field-sizing:content] bg-transparent px-2 py-1 text-[clamp(1.35rem,1.1rem+1vw,1.75rem)] font-medium leading-snug tracking-[-0.02em] transition-colors placeholder:text-panel-muted hover:bg-white/5 focus:bg-white/5"
            />
          </label>
          <dl className={cx("gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-7", parts.length > 5 ? "grid grid-cols-3" : "flex flex-wrap")}>
            {parts.map((p) => (
              <div key={p.key} className="flex flex-col-reverse sm:flex-row sm:items-baseline sm:gap-2">
                <dt className="text-[13px] text-panel-muted sm:text-[15px]">{p.label}</dt>
                <dd className="text-lg font-medium sm:text-[15px]">{p.done}/{p.total}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div role="status" aria-label={`${done} of ${total} complete`} className="flex items-center gap-5 lg:flex-row-reverse">
          <ProgressMark percent={percent} onPanel className="w-24 sm:w-36" />
          <p className="lg:text-right">
            <span className="block text-[clamp(2.75rem,2rem+3vw,4rem)] font-semibold leading-none tracking-[-0.05em]">{percent}%</span>
            <span className="mt-2 block text-[15px] text-panel-muted">{percent === 100 ? "Complete, alhamdulillah" : `${done} of ${total} done`}</span>
          </p>
        </div>
      </div>
      <PrayerRow settings={settings} times={times} next={next} now={now} className="border-t border-panel-line pt-2" />
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-panel-line px-5 py-1.5 text-[15px] text-panel-muted sm:px-8">
        <p className="py-1.5">
          {!settings ? "See today's prayer times, wherever you are."
            : !times ? `The sun gives no clear times in ${settings.place.name} on this date. Please follow your local mosque.`
            : `${settings.place.name}, ${METHODS[settings.method]}. Sunrise ${clock(times.sunrise, settings.place.timeZone)}.${live && elsewhere(now, settings.place.timeZone) ? " Your device is in another time zone, and these are local times there." : ""}`}
        </p>
        <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-lg font-medium text-on-panel">{settings ? "Adjust" : "Set my city"}<span className="sr-only">{settings ? " prayer times" : " for prayer times"}</span></button>
      </div>
      {editing && <PrayerTimesDialog onClose={() => setEditing(false)} />}
    </Panel>
  );
}
