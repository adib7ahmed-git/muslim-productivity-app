"use client";

import { useState } from "react";
import { QuranTarget } from "@/components/quran/quran-section";
import { Columns, cx, Dot, Group, Input, inset, PageHeader, Panel, ProgressBar, Row, Section, Segmented } from "@/components/ui";
import { addDays, daysBetween, daysUpTo, formatDate, longDate } from "@/lib/dates";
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
      <PageHeader title={currentDay ? `Day ${currentDay} of Ramadan` : until > 0 ? `Ramadan in ${until} ${until === 1 ? "day" : "days"}` : "Ramadan is complete"}>
        <p>
          {currentDay
            ? currentDay === ramadan.length ? "The last day" : `${ramadan.length - currentDay} ${ramadan.length - currentDay === 1 ? "day remains" : "days remain"}`
            : `${until > 0 ? "Expected to begin" : "It began on"} ${longDate(ramadan.start)}${until > 0 ? ", subject to moon sighting" : ""}`}
        </p>
      </PageHeader>

      <Columns
        className="mt-6"
        main={<>
          <Panel aria-labelledby="fasts-title" className="px-4 pb-5 pt-5 sm:px-7 sm:pt-6">
            <h2 id="fasts-title" className="text-lead">{until > 0 ? "The month ahead" : `${totals.kept} ${totals.kept === 1 ? "fast" : "fasts"} kept`}</h2>
            <p className="text-support text-panel-muted">{until > 0 ? "Each day fills in as you record it." : [totals.missed > 0 && `${totals.missed} missed`, totals.exempt > 0 && `${totals.exempt} exempt`, `${totals.taraweeh} ${totals.taraweeh === 1 ? "night" : "nights"} of Taraweeh`].filter(Boolean).join(", ")}</p>
            <div className="mt-5 grid grid-cols-6 justify-items-center gap-y-1.5 sm:grid-cols-10">
              {Array.from({ length: ramadan.length }, (_, i) => i + 1).map((n) => {
                const date = addDays(ramadan.start, n - 1);
                const log = logFor(date);
                const status = log.exempt ? "exempt" : log.fast === "kept" ? "fasted" : log.fast === "missed" ? "missed" : "not recorded";
                return (
                  <button
                    key={n} type="button" aria-pressed={n === day} onClick={() => setPicked(n)}
                    aria-label={`Day ${n}, ${formatDate(date, { day: "numeric", month: "long" })}, ${status}${log.taraweeh ? ", Taraweeh prayed" : ""}`}
                    className="group grid w-12 justify-items-center gap-1 rounded-control pb-1.5 pt-1"
                  >
                    <span className={cx(
                      "grid size-9 place-items-center rounded-full text-support tabular-nums outline-offset-2 transition-colors group-aria-pressed:outline-2 group-aria-pressed:outline-panel-muted",
                      status === "fasted" ? "bg-on-panel font-semibold text-panel" : status === "not recorded" ? "border border-panel-line text-panel-muted group-hover:border-panel-muted" : "bg-panel-fill text-panel-muted",
                      n === currentDay && status !== "fasted" && "border-2 border-on-panel font-semibold text-on-panel",
                    )}>{n}</span>
                    <Dot className={cx(!log.taraweeh && "opacity-0")} />
                  </button>
                );
              })}
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-meta text-panel-muted">
              <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded-full bg-on-panel" />Fast kept</li>
              <li className="flex items-center gap-2"><Dot />Taraweeh prayed</li>
              <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded-full bg-panel-fill ring-1 ring-inset ring-panel-line" />Missed or exempt</li>
            </ul>
          </Panel>

          <Challenges pages={totals.pages} taraweeh={totals.taraweeh} />
        </>}
        side={<>
          <Section id="day" title={longDate(pickedDate)} aside={`Day ${day}`}>
            <Group className={cx(inset, "py-4")}><FastControls date={pickedDate} /></Group>
          </Section>

          <Section id="khatm" title="Quran completion">
            <Group className="divide-y divide-line">
              <div className={cx(inset, "py-4")}>
                <p><span className="text-title">{totals.pages}</span> <span className="ml-1 text-muted">of {MUSHAF_PAGES} pages, {readPercent}%</span></p>
                <ProgressBar value={totals.pages} max={MUSHAF_PAGES} label="Quran pages read this Ramadan" className="mt-3" />
                <p className="mt-3 text-support text-muted">
                  {totals.pages >= MUSHAF_PAGES ? "Completed this Ramadan." : over ? "Every page you read still counts." : `${totals.pagesPerDay} pages a day finishes it by day ${ramadan.length}.`}
                </p>
              </div>
              <Row label="Daily target" tight><QuranTarget bare /></Row>
            </Group>
          </Section>

          <Section id="worship-days" title="Daily worship" aside="Last seven days">
            <Group className={cx(inset, "py-4")}><WorshipBars /></Group>
          </Section>
        </>}
      />

      <Section id="dates" title="Ramadan dates" className="mt-section">
        <Group className="divide-y divide-line">
          <p className={cx(inset, "py-4 text-support text-muted")}>These dates are calculated. Change them once the moon is sighted where you are.</p>
          <StartDate />
          <Row label="Length of the month">
            <Segmented
              label="Length of the month" value={String(data.ramadan.length) as "29" | "30"} className="w-full sm:w-64"
              options={[{ value: "29", label: "29 days" }, { value: "30", label: "30 days" }]}
              onChange={(v) => setRamadan({ ...ramadan, length: v === "29" ? 29 : 30 })}
            />
          </Row>
        </Group>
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
    <Row label={<label htmlFor="ramadan-start">First day of fasting</label>} hint={wrong && <span id="ramadan-start-help" role="alert" className="text-danger">Choose a date within a year of today.</span>}>
      <div className="w-full sm:w-64">
        <Input
          id="ramadan-start" type="date" value={typed ?? ramadan.start} min={addDays(today, -400)} max={addDays(today, 400)}
          aria-invalid={wrong} aria-describedby={wrong ? "ramadan-start-help" : undefined}
          onChange={(e) => {
            setTyped(e.target.value);
            if (near(e.target.value)) setRamadan({ ...ramadan, start: e.target.value });
          }}
          onBlur={() => setTyped(null)}
        />
      </div>
    </Row>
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
      <Group className="divide-y divide-line">
        {items.map(({ label, value, max, now }) => (
          <div key={label} className={cx(inset, "py-3.5")}>
            <p className="mb-2 flex justify-between gap-4">
              <span>{label}</span>
              <span className="flex shrink-0 items-center gap-2 text-support tabular-nums text-muted">{value >= max ? <><Dot /> Reached</> : `${value} of ${max}`}</span>
            </p>
            <ProgressBar value={value} max={max} label={label} />
            {now !== undefined && now > 0 && <p className="mt-1.5 text-support text-muted">Current streak: {now} {now === 1 ? "day" : "days"}</p>}
          </div>
        ))}
      </Group>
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
          <li key={date} className="grid grid-cols-[2.75rem_minmax(0,1fr)_3.75rem] items-center gap-3 text-support">
            <span>{date === today ? "Today" : formatDate(date, { weekday: "short" })}</span>
            <ProgressBar value={done} max={total} label={`Worship on ${formatDate(date, { weekday: "long" })}`} />
            <span className="text-right tabular-nums text-muted">{done} of {total}</span>
          </li>
        );
      })}
    </ul>
  );
}
