"use client";

import Link from "next/link";
import { useState } from "react";
import { ProgressMark } from "@/components/brand/logo";
import { Empty, PageHeader, Panel, ProgressBar, Section, Segmented } from "@/components/ui";
import { daysBetween, daysUpTo } from "@/lib/dates";
import { average, averageBefore, consistency, insights, streak, trackedFrom, tracks } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { DayBars } from "./day-bars";
import { Matrix } from "./matrix";

export function ProgressScreen() {
  const { data, today } = useAppState();
  const [period, setPeriod] = useState<"7" | "30">("7");
  const length = Number(period);
  const days = daysUpTo(today, length);
  const from = trackedFrom(data, today);
  const { prayers, practices } = tracks(data);
  const found = insights(data, today, length);
  const { percent, days: settled } = average(data, days, today), mean = percent ?? 0;
  const prayerDays = settled.reduce((n, d) => n + prayers.filter((p) => p.on(d) === 1).length, 0);
  const past = averageBefore(data, today, length);

  return (
    <>
      <PageHeader
        title="Progress"
        aside={<div className="w-full sm:w-64"><Segmented label="Period" value={period} onChange={setPeriod} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} /></div>}
      >
        <p>What you return to matters more than what you miss.</p>
      </PageHeader>

      <Panel aria-label="Summary" className="mt-6 grid grid-cols-1 gap-x-12 gap-y-7 p-5 sm:mt-8 sm:p-8 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-center gap-5 sm:gap-7">
          <ProgressMark percent={mean} onPanel className="w-24 sm:w-32" />
          <p>
            <span className="block text-[clamp(2.75rem,2rem+3vw,4rem)] font-semibold leading-none tracking-[-0.05em]">{mean}%</span>
            <span className="mt-2 block text-[15px] text-panel-muted">
              average day{past !== null && past !== mean && `, ${past < mean ? "up" : "down"} from ${past}%`}
            </span>
            <span className="block text-[15px] text-panel-muted">{prayerDays} {prayerDays === 1 ? "prayer" : "prayers"} recorded</span>
          </p>
        </div>
        {found.length > 0 ? (
          <ul className="grid grid-cols-1 content-center gap-x-10 gap-y-5 border-panel-line max-lg:border-t max-lg:pt-6 sm:grid-cols-2 lg:border-l lg:pl-12">
            {found.map((i) => (
              <li key={i.title}>
                <p className="font-medium leading-snug">{i.title}</p>
                <p className="mt-1 text-[15px] leading-snug text-panel-muted">{i.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="self-center text-panel-muted">Insights appear after three days of records. {daysBetween(from, today) === 0 ? "This is your first day." : ""}</p>
        )}
      </Panel>

      <Section id="days" title="Day by day" className="mt-10"><DayBars data={data} days={days} from={from} today={today} /></Section>

      <Section id="practices" title="Consistency and streaks" className="mt-12">
        {practices.length === 2 && <div className="mb-6"><Empty action={<Link href="/worship" className="inline-flex min-h-11 items-center font-medium text-accent">Add a practice</Link>}>Add dhikr or habits to see them here beside your prayers and Quran.</Empty></div>}
        <ul className="grid grid-cols-1 gap-x-14 gap-y-6 lg:grid-cols-2">
          {practices.map((track) => {
            const c = consistency(track, days, today, from), run = streak(track, today, from);
            const percent = Math.round((c.rate ?? 0) * 100);
            return (
              <li key={track.id}>
                <p className="mb-2 flex items-baseline justify-between gap-4">
                  <span className="min-w-0 break-words font-medium">{track.label}</span>
                  <span className="shrink-0">{c.rate === null ? <span className="text-muted">Not yet</span> : `${percent}%`}</span>
                </p>
                <ProgressBar value={percent} max={100} label={`${track.label} consistency`} />
                <p className="mt-2 text-sm text-muted">
                  {run.best === 0 ? "Ready to begin" : `${run.current > 0 ? `${run.current} in a row` : "Ready to begin again"}, best ${run.best}`}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="prayer-map" title="Prayer by prayer" className="mt-12">
        <Matrix tracks={prayers} days={days} today={today} from={from} caption={`Each prayer over the past ${length} days`} />
      </Section>
    </>
  );
}
