"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FastControls } from "@/components/ramadan/fast-controls";
import { Button, Columns, cx, Dot, Figures, Group, IconButton, inset, PageHeader, Section, SourceLink, textAction } from "@/components/ui";
import { FASTING_SOURCES } from "@/lib/content";
import { addDays, formatDate, fromKey, hijriDate, hijriDayMonth, longDate, toKey, weekday, type DateKey } from "@/lib/dates";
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

  return (
    <>
      <PageHeader title="Fasting"><p>Voluntary and Ramadan fasts in one calendar.</p></PageHeader>

      <Columns
        className="mt-6"
        main={<Calendar month={month} setMonth={setMonth} picked={picked} pick={pick} />}
        side={<>
          <DayDetail key={picked} date={picked} />
          <Section id="next" title="Coming up">
            <Group className="divide-y divide-line overflow-hidden">
              {nextSuggested(today, data, 4).map(({ date, kind }) => (
                <button key={date} type="button" onClick={() => pick(date)} className={cx("flex min-h-row w-full items-center justify-between gap-3 text-left transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2", inset)}>
                  <span>{formatDate(date, { weekday: "long", day: "numeric", month: "short" }).replace(",", "")}</span>
                  <span className="shrink-0 text-support text-muted">{data.logs[date]?.fastIntended ? "Intended" : kind === "white" ? FAST_LABEL.white : ""}</span>
                </button>
              ))}
            </Group>
          </Section>
        </>}
      />

      <Section id="stats" title="Your fasting" className="mt-section">
        <Group className={cx(inset, "py-5")}>
          <Figures items={[
            { label: "Voluntary this month", value: totals.month },
            { label: "Voluntary this year", value: totals.year },
            { label: "Mondays and Thursdays", value: totals.monThu },
            { label: "Ayyam al-Beed", value: totals.white },
            { label: "Ramadan this year", value: totals.ramadan },
          ]} />
        </Group>
      </Section>

      <p className="mt-6 max-w-[80ch] text-support text-muted">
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
      <Group className="px-2 pb-4 pt-2 sm:px-4 sm:pt-3">
        <div className="flex items-center justify-between pl-2">
          <h2 id="month-title" aria-live="polite" className="text-heading">{formatDate(month, { month: "long", year: "numeric" })}</h2>
          <div className="flex items-center">
            {month !== monthStart(today) && <button type="button" onClick={() => pick(today)} className={cx(textAction, "my-0 px-3")}>Today</button>}
            <IconButton aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={19} aria-hidden /></IconButton>
            <IconButton aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={19} aria-hidden /></IconButton>
          </div>
        </div>
        <div aria-hidden className="mt-2 grid grid-cols-7 text-center text-meta text-muted">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="pb-1.5">{d}</span>)}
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
                  "relative grid h-12 min-w-0 place-content-center justify-items-center rounded-control leading-tight transition-colors aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-accent sm:h-16",
                  kept ? "bg-accent text-on-accent" : intended ? "border border-dashed border-accent bg-accent-soft" : special ? "bg-accent-soft hover:bg-fill-strong" : "hover:bg-fill",
                )}
              >
                {kept && <Dot className="absolute right-1.5 top-1.5 max-sm:right-1 max-sm:top-1 max-sm:size-1" />}
                <span className={cx("tabular-nums", date === today && "font-bold underline decoration-2 underline-offset-4")}>{Number(date.slice(8))}</span>
                <span className={cx("mt-0.5 text-meta tabular-nums", kept ? "opacity-80" : "text-muted")}>{log.fast === "missed" && !log.exempt ? <><span className="max-[24rem]:hidden">Missed</span><span className="min-[24rem]:hidden">–</span></> : hijriDayMonth(date, hijriOffset).day}</span>
              </button>
            );
          })}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 px-2 text-meta text-muted">
          <Key className="bg-accent">Fasted</Key>
          <Key className="bg-accent-soft ring-1 ring-inset ring-line">Ramadan or suggested</Key>
          <Key className="border border-dashed border-accent bg-accent-soft">Intended</Key>
          <li>The small number is the Hijri day</li>
        </ul>
      </Group>
    </section>
  );
}

const Key = ({ className, children }: { className: string; children: string }) => <li className="flex items-center gap-1.5"><span aria-hidden className={cx("size-3.5 rounded-[4px]", className)} />{children}</li>;

function DayDetail({ date }: { date: DateKey }) {
  const { data, today, logFor, updateLog, hijriOffset } = useAppState();
  const log = logFor(date), kind = fastKind(date, data), kept = !log.exempt && log.fast === "kept";
  const inOwnRamadan = seasons(data).some((r) => ramadanDay(date, r) !== null);
  const noFast = kind === "eid" || kind === "tashriq";

  return (
    <Section id="picked" title={longDate(date)}>
      <Group className={cx(inset, "py-4")}>
        <p className="mb-3 text-support text-muted">{hijriDate(date, hijriOffset)}{kind !== "other" && `, ${FAST_LABEL[kind]}`}</p>
        {inOwnRamadan ? <FastControls date={date} />
          : noFast && !kept ? <p>Fasting is not suggested on this day.</p>
          : date > today ? (
            <Button tone={log.fastIntended ? "quiet" : "solid"} aria-pressed={Boolean(log.fastIntended)} onClick={() => updateLog(date, { fastIntended: !log.fastIntended })} className="w-full">
              {log.fastIntended ? "Remove intention" : "I intend to fast"}
            </Button>
          ) : (
            <Button tone={kept ? "quiet" : "solid"} aria-pressed={kept} onClick={() => updateLog(date, kept ? { fast: undefined } : { fast: "kept", exempt: false })} className="w-full">
              {kept ? "Undo this fast" : date === today ? "I fasted today" : "I fasted this day"}
            </Button>
          )}
      </Group>
    </Section>
  );
}
