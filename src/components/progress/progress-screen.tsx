"use client";

import Link from "next/link";
import { useState } from "react";
import { cx, Empty, Group, inset, PageHeader, Panel, ProgressBar, Ring, Section, Segmented, textAction } from "@/components/ui";
import { daysBetween, daysUpTo } from "@/lib/dates";
import { average, averageBefore, consistency, daySummary, insights, streak, trackedFrom, tracks } from "@/lib/tracking";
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
        aside={<Segmented className="w-full @2xl:w-56" label="Period" value={period} onChange={setPeriod} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} />}
      >
        <p>What you return to matters more than what you miss.</p>
      </PageHeader>

      <Panel aria-label="Summary" className="mt-6 grid grid-cols-1 gap-x-10 gap-y-6 p-5 sm:p-7 @3xl:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-center gap-5">
          <Ring percent={mean} onPanel className="size-24 sm:size-28"><span className="text-title">{mean}%</span></Ring>
          <p className="max-w-[18ch]">
            <span className="block text-heading">Average day</span>
            <span className="mt-1 block text-support text-panel-muted">{past !== null && past !== mean && `${past < mean ? "Up" : "Down"} from ${past}%. `}{prayerDays} {prayerDays === 1 ? "prayer" : "prayers"} recorded.</span>
          </p>
        </div>
        {found.length > 0 ? (
          <ul className="grid grid-cols-1 content-center gap-x-8 gap-y-4 border-panel-line max-@3xl:border-t max-@3xl:pt-5 @2xl:grid-cols-2 @3xl:border-l @3xl:pl-10">
            {found.map((i) => (
              <li key={i.title}>
                <p className="font-medium leading-snug">{i.title}</p>
                <p className="mt-0.5 text-support text-panel-muted">{i.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="self-center text-panel-muted">Insights appear after three days of records. {daysBetween(from, today) === 0 ? "This is your first day." : ""}</p>
        )}
      </Panel>

      <Section id="days" title="Day by day" className="mt-section">
        <Group className={cx(inset, "py-5")}>
          <DayBars
            label="Completion by day" days={days} from={from} today={today} top={100} ticks={[100, 50, 0]} unit="%" value={(d) => daySummary(data, d).percent}
            say={(d) => { const { done, total, percent } = daySummary(data, d); return `${done} of ${total} done, ${percent}%`; }}
          />
        </Group>
      </Section>

      <Section id="practices" title="Consistency and streaks" className="mt-section">
        <Group className="overflow-hidden">
          {practices.length === 2 && <div className="border-b border-line"><Empty action={<div className="flex gap-6"><Link href="/dhikr" className={textAction}>Add dhikr</Link><Link href="/goals" className={textAction}>Add a habit</Link></div>}>Add dhikr or habits to see them here beside your prayers and Quran.</Empty></div>}
          {/* Lines on every edge, of which the outer ones fall outside the group. */}
          <ul className="-mb-px -mr-px grid grid-cols-1 @3xl:grid-cols-2">
            {practices.map((track) => {
              const c = consistency(track, days, today, from), run = streak(track, today, from);
              const percent = Math.round((c.rate ?? 0) * 100);
              return (
                <li key={track.id} className={cx("border-b border-r border-line py-3.5", inset)}>
                  <p className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 break-words">{track.label}</span>
                    <span className="shrink-0 font-medium">{c.rate === null ? <span className="font-normal text-muted">Not yet</span> : `${percent}%`}</span>
                  </p>
                  <ProgressBar value={percent} max={100} label={`${track.label} consistency`} className="mt-2" />
                  <p className="mt-2 text-support text-muted">
                    {run.best === 0 ? "Ready to begin" : `${run.current > 0 ? `${run.current} in a row` : "Ready to begin again"}, best ${run.best}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </Group>
      </Section>

      <div className={cx("mt-section grid grid-cols-1 items-start gap-section", length === 7 && "@3xl:grid-cols-2")}>
        <Section id="prayer-map" title="Prayer by prayer">
          <Group className={cx(inset, "py-4")}><Matrix tracks={prayers} days={days} today={today} from={from} caption={`Each prayer over the past ${length} days`} /></Group>
        </Section>
        <Section id="practice-map" title="Practice by practice">
          <Group className={cx(inset, "py-4")}><Matrix tracks={practices} days={days} today={today} from={from} caption={`Each practice over the past ${length} days`} /></Group>
        </Section>
      </div>
    </>
  );
}
