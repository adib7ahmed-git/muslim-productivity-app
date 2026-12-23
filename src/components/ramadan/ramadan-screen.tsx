"use client";

import { useState } from "react";
import { ProgressMark } from "@/components/brand/logo";
import { QuranTarget } from "@/components/quran/quran-section";
import { FastingTabs } from "@/components/shell/fasting-tabs";
import { cx, fieldClass, PageHeader, Panel, ProgressBar, Section, Segmented } from "@/components/ui";
import { addDays, daysBetween, daysUpTo, formatDate } from "@/lib/dates";
import { MUSHAF_PAGES, ramadanTotals } from "@/lib/progress";
import { streak, trackedFrom, tracks, worshipProgress, type Track } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { FastControls } from "./fast-controls";

export function RamadanScreen() {
  const { data, today, logs, logFor, ramadan, setRamadan, ramadanDayOf } = useAppState();
  const currentDay = ramadanDayOf(today);
  const [picked, setPicked] = useState<number | null>(null);
  const day = Math.min(picked ?? currentDay ?? 1, ramadan.length);
  const pickedDate = addDays(ramadan.start, day - 1);
  const totals = ramadanTotals(logs, ramadan, today);
  const until = daysBetween(today, ramadan.start);
  const over = until < 0 && !currentDay;
  const readPercent = Math.round((totals.pages / MUSHAF_PAGES) * 100);

  return (
    <>
      <FastingTabs />
      <PageHeader title={currentDay ? `Day ${currentDay} of Ramadan` : until > 0 ? `Ramadan in ${until} ${until === 1 ? "day" : "days"}` : "Ramadan is complete"}>
        <p>
          {currentDay
            ? currentDay === ramadan.length ? "The last day" : `${ramadan.length - currentDay} ${ramadan.length - currentDay === 1 ? "day remains" : "days remain"}`
            : `${until > 0 ? "Expected to begin" : "It began on"} ${formatDate(ramadan.start, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}${until > 0 ? ", subject to moon sighting" : ""}`}
        </p>
      </PageHeader>

      <Panel aria-labelledby="fasts-title" className="mt-6 px-3 py-6 sm:mt-8 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-2 sm:px-0">
          <h2 id="fasts-title" className="text-2xl font-semibold tracking-[-0.02em]">{totals.kept} {totals.kept === 1 ? "fast" : "fasts"} kept</h2>
          <p className="text-[15px] text-panel-muted">{[totals.missed > 0 && `${totals.missed} missed`, totals.exempt > 0 && `${totals.exempt} exempt`, `${totals.taraweeh} ${totals.taraweeh === 1 ? "night" : "nights"} of Taraweeh`].filter(Boolean).join(", ")}</p>
        </div>
        <div className="mt-6 grid grid-cols-6 gap-x-0.5 gap-y-1 sm:grid-cols-10 sm:gap-x-1 sm:gap-y-2">
          {Array.from({ length: ramadan.length }, (_, i) => i + 1).map((n) => {
            const date = addDays(ramadan.start, n - 1);
            const log = logFor(date);
            const status = log.exempt ? "exempt" : log.fast === "kept" ? "fasted" : log.fast === "missed" ? "missed" : "not recorded";
            return (
              <button
                key={n} type="button" aria-pressed={n === day} onClick={() => setPicked(n)}
                aria-label={`Day ${n}, ${formatDate(date, { day: "numeric", month: "long" })}, ${status}${log.taraweeh ? ", Taraweeh prayed" : ""}`}
                className="grid min-w-0 justify-items-center gap-1.5 rounded-xl px-1 pb-2 pt-3 text-[13px] text-panel-muted transition-colors hover:bg-white/5 aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-panel-muted aria-pressed:text-on-panel"
              >
                <ProgressMark percent={!log.exempt && log.fast === "kept" ? 100 : 0} dot={Boolean(log.taraweeh)} onPanel className="w-8 sm:w-9" />
                <span className={cx(n === currentDay && "font-semibold text-on-panel")}>{n}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-5 px-2 text-sm text-panel-muted sm:px-0">A filled bowl is a fast kept. A gold diamond is Taraweeh prayed.</p>
      </Panel>

      <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-2">
        <Section id="day" title={formatDate(pickedDate, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")} aside={`Day ${day}`}>
          <FastControls date={pickedDate} />
        </Section>

        <Section id="khatm" title="Quran completion" aside={<label className="flex items-center gap-1.5">Daily target <QuranTarget className="-my-2 min-h-11 rounded-lg bg-transparent text-base font-medium text-ink sm:text-sm" /></label>}>
          <p><span className="text-[2.5rem] font-semibold leading-none tracking-[-0.04em]">{totals.pages}</span> <span className="ml-1 text-muted">of {MUSHAF_PAGES} pages, {readPercent}%</span></p>
          <div className="mt-4"><ProgressBar value={totals.pages} max={MUSHAF_PAGES} label="Quran pages read this Ramadan" /></div>
          <p className="mt-3 text-[15px] text-muted">
            {totals.pages >= MUSHAF_PAGES ? "Completed this Ramadan." : over ? "Every page you read still counts." : `${totals.pagesPerDay} pages a day finishes it by day ${ramadan.length}.`}
          </p>
        </Section>

        <Challenges pages={totals.pages} taraweeh={totals.taraweeh} />

        <Section id="worship-days" title="Daily worship" aside="Last seven days">
          <WorshipBars />
        </Section>
      </div>

      <Section id="dates" title="Ramadan dates" className="mt-12">
        <p className="mb-4 max-w-[60ch] text-[15px] text-muted">These dates are calculated. Change them once the moon is sighted where you are.</p>
        <div className="grid grid-cols-1 items-end gap-4 sm:max-w-xl sm:grid-cols-2">
          <label className="grid gap-2 text-sm text-muted">
            First day of fasting
            <StartDate />
          </label>
          <div className="grid gap-2 text-sm text-muted">
            Length of the month
            <Segmented
              label="Length of the month" value={String(data.ramadan.length) as "29" | "30"}
              options={[{ value: "29", label: "29 days" }, { value: "30", label: "30 days" }]}
              onChange={(v) => setRamadan({ ...ramadan, length: v === "29" ? 29 : 30 })}
            />
          </div>
        </div>
      </Section>
    </>
  );
}

/** Half-typed dates, such as the year 0002, stay in the box and are never saved. */
function StartDate() {
  const { today, ramadan, setRamadan } = useAppState();
  const [typed, setTyped] = useState<string | null>(null);
  const near = (date: string) => Boolean(date) && Math.abs(daysBetween(today, date)) <= 400;
  const wrong = typed !== null && !near(typed);
  return (
    <>
      <input
        id="ramadan-start" type="date" value={typed ?? ramadan.start} min={addDays(today, -400)} max={addDays(today, 400)}
        aria-invalid={wrong} aria-describedby={wrong ? "ramadan-start-help" : undefined}
        onChange={(e) => {
          setTyped(e.target.value);
          if (near(e.target.value)) setRamadan({ ...ramadan, start: e.target.value });
        }}
        onBlur={() => setTyped(null)}
        className={cx(fieldClass, "min-h-12 w-full")}
      />
      {wrong && <span id="ramadan-start-help">Choose a date within a year of today.</span>}
    </>
  );
}

/** Personal milestones, counted from what has been recorded. */
function Challenges({ pages, taraweeh }: { pages: number; taraweeh: number }) {
  const { data, today, ramadan } = useAppState();
  const end = addDays(ramadan.start, ramadan.length - 1);
  const last = today < end ? today : end;
  const fasts: Track = { id: "fast", label: "Fasts", on: (d) => (data.logs[d]?.exempt ? null : Number(data.logs[d]?.fast === "kept")) };
  const fasting = streak(fasts, last, ramadan.start), prayers = streak(tracks(data).practices[0], last, ramadan.start);
  const items = [
    { label: "Ten fasts in a row", value: fasting.best, max: 10, now: fasting.current },
    { label: "All five prayers, seven days in a row", value: prayers.best, max: 7, now: prayers.current },
    { label: "Ten nights of Taraweeh", value: taraweeh, max: 10 },
    { label: "Complete the Quran", value: pages, max: MUSHAF_PAGES },
  ];
  return (
    <Section id="challenges" title="Challenges">
      <ul className="grid gap-5">
        {items.map(({ label, value, max, now }) => (
          <li key={label}>
            <p className="mb-2 flex justify-between gap-4">
              <span>{label}</span>
              <span className="shrink-0 text-muted">{value >= max ? "Reached" : `${value} of ${max}`}</span>
            </p>
            <ProgressBar value={value} max={max} label={label} />
            {now !== undefined && now > 0 && <p className="mt-1.5 text-sm text-muted">Current streak: {now} {now === 1 ? "day" : "days"}</p>}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function WorshipBars() {
  const { data, today } = useAppState();
  const from = trackedFrom(data, today);
  return (
    <ul className="grid gap-3">
      {daysUpTo(today, 7).filter((d) => d >= from).reverse().map((date) => {
        const { done, total } = worshipProgress(data, date);
        return (
          <li key={date} className="grid grid-cols-[3.5rem_minmax(0,1fr)_4rem] items-center gap-3 text-[15px]">
            <span>{date === today ? "Today" : formatDate(date, { weekday: "short" })}</span>
            <ProgressBar value={done} max={total} label={`Worship on ${formatDate(date, { weekday: "long" })}`} />
            <span className="text-right text-muted">{done} of {total}</span>
          </li>
        );
      })}
    </ul>
  );
}
