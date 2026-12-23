"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProgressMark } from "@/components/brand/logo";
import { FastControls } from "@/components/ramadan/fast-controls";
import { FastingTabs } from "@/components/shell/fasting-tabs";
import { Button, cx, IconButton, PageHeader, Section, SourceLink } from "@/components/ui";
import { FASTING_SOURCES } from "@/lib/content";
import { addDays, formatDate, fromKey, hijriDate, hijriDayMonth, toKey, weekday, type DateKey } from "@/lib/dates";
import { FAST_LABEL, fastKind, fastTotals, isSuggested, nextSuggested } from "@/lib/fasting";
import { ramadanDay } from "@/lib/progress";
import { seasons } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

const monthStart = (key: DateKey) => `${key.slice(0, 7)}-01`;
const addMonths = (key: DateKey, n: number) => {
  const d = fromKey(monthStart(key));
  d.setMonth(d.getMonth() + n);
  return toKey(d);
};

export function FastingScreen() {
  const { data, today } = useAppState();
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(monthStart(today));
  const totals = fastTotals(data, today);
  const pick = (date: DateKey) => { setPicked(date); setMonth(monthStart(date)); };

  const stats = [
    { label: "Voluntary this month", value: totals.month },
    { label: "Voluntary this year", value: totals.year },
    { label: "Mondays and Thursdays", value: totals.monThu },
    { label: "Ayyam al-Beed", value: totals.white },
    { label: "Ramadan this year", value: totals.ramadan },
  ];

  return (
    <>
      <FastingTabs />
      <PageHeader title="Fasting"><p>Voluntary and Ramadan fasts in one calendar.</p></PageHeader>

      <div className="mt-8 grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Calendar month={month} setMonth={setMonth} picked={picked} pick={pick} />
        <div className="grid grid-cols-1 content-start gap-10">
          <DayDetail key={picked} date={picked} />
          <Section id="next" title="Coming up">
            <ul className="-my-1">
              {nextSuggested(today, data, 4).map(({ date, kind }) => (
                <li key={date}>
                  <button type="button" onClick={() => pick(date)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg text-left">
                    <span>{formatDate(date, { weekday: "long", day: "numeric", month: "short" }).replace(",", "")}</span>
                    <span className="shrink-0 text-sm text-muted">{data.logs[date]?.fastIntended ? "Intended" : kind === "white" ? FAST_LABEL.white : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <Section id="stats" title="Your fasting" className="mt-12">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-2">
              <dt className="text-[15px] text-muted">{label}</dt>
              <dd className="text-[2.5rem] font-semibold leading-none tracking-[-0.04em]">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <p className="mt-10 max-w-[75ch] text-sm leading-relaxed text-muted">
        Suggested days follow <SourceLink {...FASTING_SOURCES["mon-thu"]} /> for Mondays and Thursdays, and <SourceLink {...FASTING_SOURCES.white} /> for
        the 13th, 14th and 15th of the lunar month. The two Eids (<SourceLink {...FASTING_SOURCES.eid} />) and the days of
        Tashriq (<SourceLink {...FASTING_SOURCES.tashriq} />) are never suggested. Hijri dates are calculated and may differ from local moon sighting; you can shift them in Settings.
      </p>
    </>
  );
}

function Calendar({ month, setMonth, picked, pick }: { month: DateKey; setMonth: (m: DateKey) => void; picked: DateKey; pick: (d: DateKey) => void }) {
  const { data, today, logFor, hijriOffset } = useAppState();
  const lead = (weekday(month) + 6) % 7; // Weeks start on Monday.
  const length = fromKey(addDays(addMonths(month, 1), -1)).getDate();
  const days = Array.from({ length }, (_, i) => addDays(month, i));

  return (
    <section aria-labelledby="month-title">
      <div className="flex items-center justify-between">
        <h2 id="month-title" aria-live="polite" className="text-lg font-semibold tracking-[-0.015em]">{formatDate(month, { month: "long", year: "numeric" })}</h2>
        <div className="flex">
          {month !== monthStart(today) && <button type="button" onClick={() => pick(today)} className="min-h-11 rounded-lg px-3 text-[15px] font-medium text-accent">Today</button>}
          <IconButton aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={19} aria-hidden /></IconButton>
          <IconButton aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={19} aria-hidden /></IconButton>
        </div>
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-7 text-center text-[13px] text-muted">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="pb-2">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((date, i) => {
          const log = logFor(date), kind = fastKind(date, data);
          const kept = !log.exempt && log.fast === "kept", intended = log.fastIntended && !log.fast && date >= today;
          const special = kind === "ramadan" || isSuggested(kind);
          const status = kept ? "fasted" : log.exempt ? "exempt" : log.fast === "missed" ? "missed" : intended ? "intended" : "";
          return (
            <button
              key={date} type="button" aria-pressed={date === picked} onClick={() => pick(date)}
              aria-current={date === today ? "date" : undefined}
              aria-label={[formatDate(date, { weekday: "long", day: "numeric", month: "long" }), kind !== "other" && FAST_LABEL[kind], status].filter(Boolean).join(", ")}
              style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={cx(
                "relative grid h-[4.25rem] min-w-0 content-between justify-items-center rounded-xl py-2 transition-colors hover:bg-sunken aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-accent sm:h-20",
                special && !kept && "bg-accent-soft",
                kept && "bg-panel text-on-panel hover:bg-panel",
              )}
            >
              <span className={cx("text-[15px]", date === today && "font-bold underline decoration-2 underline-offset-4")}>{Number(date.slice(8))}</span>
              {kept || intended
                ? <ProgressMark percent={kept ? 100 : 0} dot onPanel={kept} className="w-6" />
                : <span className="text-[13px] text-muted">{log.fast === "missed" ? "Missed" : hijriDayMonth(date, hijriOffset).day}</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">Tinted days are Ramadan or suggested for fasting. The small number is the Hijri day.</p>
    </section>
  );
}

function DayDetail({ date }: { date: DateKey }) {
  const { data, today, logFor, updateLog, hijriOffset } = useAppState();
  const log = logFor(date), kind = fastKind(date, data), kept = !log.exempt && log.fast === "kept";
  const inOwnRamadan = seasons(data).some((r) => ramadanDay(date, r) !== null);
  const noFast = kind === "eid" || kind === "tashriq";

  return (
    <Section id="picked" title={formatDate(date, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}>
      <p className="-mt-3 mb-4 text-[15px] text-muted">{hijriDate(date, hijriOffset)}{kind !== "other" && `, ${FAST_LABEL[kind]}`}</p>
      {inOwnRamadan ? <FastControls date={date} />
        : noFast && !kept ? <p className="text-muted">Fasting is not suggested on this day.</p>
        : date > today ? (
          <Button tone={log.fastIntended ? "quiet" : "solid"} aria-pressed={Boolean(log.fastIntended)} onClick={() => updateLog(date, { fastIntended: !log.fastIntended })} className="w-full">
            {log.fastIntended ? "Remove intention" : "I intend to fast"}
          </Button>
        ) : (
          <Button tone={kept ? "quiet" : "solid"} aria-pressed={kept} onClick={() => updateLog(date, kept ? { fast: undefined } : { fast: "kept", exempt: false })} className="w-full">
            {kept ? "Undo this fast" : date === today ? "I fasted today" : "I fasted this day"}
          </Button>
        )}
    </Section>
  );
}
