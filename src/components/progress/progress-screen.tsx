"use client";

import Link from "next/link";
import { useState } from "react";
import { pageWord } from "@/components/quran/quran-section";
import { cx, Empty, Figures, Fold, Group, inset, PageHeader, Panel, ProgressBar, Ring, Segmented, textAction } from "@/components/ui";
import { daysBetween, daysUpTo, formatDate, type DateKey } from "@/lib/dates";
import { fastTotals } from "@/lib/fasting";
import { MUSHAF_PAGES, throughMushaf } from "@/lib/progress";
import { average, averageBefore, consistency, daySummary, insights, quranTargetOn, streak, trackedFrom, tracks, type Track } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { DayBars } from "./day-bars";
import { Matrix } from "./matrix";

/** One number, and everything behind it a press away. */
export function ProgressScreen() {
  const { data, today } = useAppState();
  const [period, setPeriod] = useState<"7" | "30">("7");
  const length = Number(period);
  const days = daysUpTo(today, length);
  const from = trackedFrom(data, today);
  const { prayers, practices } = tracks(data);
  const found = insights(data, today, length);
  const { percent } = average(data, days, today), mean = percent ?? 0;
  const prayerDays = days.filter((d) => d >= from).reduce((n, d) => n + prayers.filter((p) => p.on(d) === 1).length, 0);
  const past = averageBefore(data, today, length);

  const run = (track: Track) => {
    const { current, best } = streak(track, today, from);
    return best === 0 ? "Ready to begin" : `${current > 0 ? `${current} in a row` : "Ready to begin again"}, best ${best}`;
  };
  const read = throughMushaf(data.logs), pages = (d: DateKey) => data.logs[d]?.pages ?? 0;
  const top = Math.max(...days.map(pages), quranTargetOn(data, today), 1);
  const fasts = fastTotals(data, today);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Progress"
        aside={<Segmented className="w-full @2xl:w-56" label="Period" value={period} onChange={setPeriod} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} />}
      />

      <Panel aria-label="Summary" className="mt-6 grid justify-items-center gap-5 px-5 py-8 text-center sm:py-10">
        <Ring percent={mean} onPanel stroke={2.5} className="size-44 sm:size-52"><span className="text-[3rem] font-semibold leading-none tracking-[-0.04em] tabular-nums">{mean}%</span></Ring>
        <p>
          <span className="block text-heading">Average day</span>
          <span className="mt-1 block text-support text-panel-muted">{past !== null && past !== mean ? `${past < mean ? "Up" : "Down"} from ${past}% the ${length} days before` : `Over the past ${length} days`}</span>
        </p>
      </Panel>

      <Group className="mt-6 divide-y divide-line overflow-hidden">
        <Fold id="insights" title="What stands out">
          {found.length > 0 ? (
            <ul className={cx(inset, "grid gap-4")}>
              {found.map((i) => (
                <li key={i.title}>
                  <p className="font-medium leading-snug">{i.title}</p>
                  <p className="mt-0.5 text-support text-muted">{i.body}</p>
                </li>
              ))}
            </ul>
          ) : <p className={cx(inset, "text-muted")}>Insights appear after three days of records.{daysBetween(from, today) === 0 && " This is your first day."}</p>}
        </Fold>
        <Fold id="days" title="Day by day">
          <div className={cx(inset, "pt-1")}>
            <DayBars
              label="Completion by day" days={days} from={from} today={today} top={100} ticks={[100, 50, 0]} unit="%" value={(d) => daySummary(data, d).percent}
              say={(d) => { const { done, total, percent } = daySummary(data, d); return `${done} of ${total} done, ${percent}%`; }}
            />
          </div>
        </Fold>
        <Fold id="prayer" title="Prayer by prayer" note={`${prayerDays} prayed`}>
          <div className={inset}><Matrix tracks={prayers} days={days} today={today} from={from} caption={`Each prayer over the past ${length} days`} /></div>
        </Fold>
        <Fold id="practices" title="Consistency and streaks">
          {practices.length === 2 && <Empty action={<div className="flex gap-6"><Link href="/dhikr" className={textAction}>Add dhikr</Link><Link href="/goals" className={textAction}>Add a habit</Link></div>}>Add dhikr or habits to see them here beside your prayers and Quran.</Empty>}
          <ul className="grid gap-5">
            {practices.map((track) => {
              const { rate } = consistency(track, days, today, from), percent = Math.round((rate ?? 0) * 100);
              return (
                <li key={track.id} className={inset}>
                  <p className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 break-words">{track.label}</span>
                    <span className="shrink-0 font-medium">{rate === null ? <span className="font-normal text-muted">Not yet</span> : `${percent}%`}</span>
                  </p>
                  <ProgressBar value={percent} max={100} label={`${track.label} consistency`} className="mt-2" />
                  <p className="mt-2 text-support text-muted">{run(track)}</p>
                </li>
              );
            })}
          </ul>
        </Fold>
        <Fold id="practice-map" title="Practice by practice">
          <div className={inset}><Matrix tracks={practices} days={days} today={today} from={from} caption={`Each practice over the past ${length} days`} /></div>
        </Fold>
        <Fold id="quran" title="Quran" note={`${read.pages} of ${MUSHAF_PAGES} pages`}>
          <div className={inset}>
            <ProgressBar value={read.pages} max={MUSHAF_PAGES} label="Pages through the mushaf" />
            <p className="mb-6 mt-3 text-support text-muted">
              {read.times > 0 && `${read.times} complete, and on the way through again. `}Counted from every page recorded since {formatDate(from, { day: "numeric", month: "long", year: "numeric" })}. Daily target: {run(practices.find((p) => p.id === "quran")!).toLowerCase()}.
            </p>
            <DayBars label="Pages by day" days={days} from={from} today={today} top={top} ticks={[top, 0]} value={pages} say={(d) => `${pages(d)} ${pageWord(pages(d))}`} />
          </div>
        </Fold>
        <Fold id="fasting" title="Fasting" note={`${fasts.year + fasts.ramadan} this year`}>
          <div className={cx(inset, "pt-1")}>
            <Figures className="@2xl:grid-flow-row @2xl:grid-cols-3" items={[
              { label: "Voluntary this month", value: fasts.month },
              { label: "Voluntary this year", value: fasts.year },
              { label: "Mondays and Thursdays", value: fasts.monThu },
              { label: "Ayyam al-Beed", value: fasts.white },
              { label: "Ramadan this year", value: fasts.ramadan },
            ]} />
          </div>
        </Fold>
      </Group>
    </div>
  );
}
