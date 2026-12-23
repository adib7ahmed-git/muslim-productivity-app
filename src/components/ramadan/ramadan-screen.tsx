"use client";

import { useState } from "react";
import { Card, cx, ProgressBar, Segmented } from "@/components/ui";
import { addDays, daysBetween, formatDate } from "@/lib/dates";
import { MUSHAF_PAGES, ramadanTotals } from "@/lib/progress";
import { useAppState } from "@/state/app-state";
import { FastCard } from "./fast-card";
import { Moon } from "./moon";

export function RamadanScreen() {
  const { today, logs, logFor, ramadan, setRamadan, ramadanDayOf } = useAppState();
  const currentDay = ramadanDayOf(today);
  const [picked, setPicked] = useState<number | null>(null);
  const day = Math.min(picked ?? currentDay ?? 1, ramadan.length);
  const totals = ramadanTotals(logs, ramadan, today);
  const until = daysBetween(today, ramadan.start);

  return (
    <div className="grid gap-4 sm:gap-5">
      <header>
        <h1 className="text-[clamp(1.7rem,5vw,2.5rem)] font-semibold leading-tight tracking-tight">
          {currentDay ? `Day ${currentDay} of Ramadan` : until > 0 ? `Ramadan in ${until} ${until === 1 ? "day" : "days"}` : "Ramadan is complete"}
        </h1>
        <p className="mt-1 text-muted">
          {currentDay
            ? `${ramadan.length - currentDay} days remain`
            : `Expected to begin ${formatDate(ramadan.start, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, subject to moon sighting`}
        </p>
      </header>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card aria-labelledby="fasts-title">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="fasts-title" className="text-lg font-semibold tracking-tight">{totals.kept} {totals.kept === 1 ? "fast" : "fasts"} kept</h2>
            <p className="text-sm text-muted">
              {totals.missed} missed, {totals.exempt} exempt
            </p>
          </div>
          <div className="mt-5 grid grid-cols-6 gap-x-1 gap-y-2 sm:gap-x-2">
            {Array.from({ length: ramadan.length }, (_, i) => i + 1).map((n) => {
              const date = addDays(ramadan.start, n - 1);
              const log = logFor(date);
              const status = log.exempt ? "exempt" : log.fast === "kept" ? "fasted" : log.fast === "missed" ? "missed" : "not recorded";
              return (
                <button
                  key={n} type="button" aria-pressed={n === day} onClick={() => setPicked(n)}
                  aria-label={`Day ${n}, ${formatDate(date, { day: "numeric", month: "long" })}, ${status}${log.taraweeh ? ", Taraweeh prayed" : ""}`}
                  className={cx(
                    "grid justify-items-center gap-1 rounded-xl px-1 py-2 text-[13px] text-muted transition-colors hover:bg-sunken aria-pressed:bg-accent-soft aria-pressed:text-ink",
                    n === currentDay && "font-semibold text-ink",
                  )}
                >
                  <Moon day={n} lit={!log.exempt && log.fast === "kept"} />
                  <span className="flex items-center gap-1">
                    {n}
                    {log.taraweeh && <span className="size-1.5 rounded-full bg-accent" />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-sm text-muted">A green moon is a fast kept. A dot beside the number is Taraweeh.</p>
        </Card>

        <div className="grid content-start gap-4 sm:gap-5">
          <FastCard date={addDays(ramadan.start, day - 1)} title={formatDate(addDays(ramadan.start, day - 1), { weekday: "long", day: "numeric", month: "short" }).replace(",", "")} />

          <Card aria-labelledby="khatm-title">
            <h2 id="khatm-title" className="text-lg font-semibold tracking-tight">Quran completion</h2>
            <p className="mt-3"><span className="text-4xl font-semibold tracking-tight">{totals.pages}</span> <span className="text-muted">of {MUSHAF_PAGES} pages</span></p>
            <div className="mt-4"><ProgressBar value={totals.pages} max={MUSHAF_PAGES} label="Quran pages read this Ramadan" /></div>
            <p className="mt-3 text-sm text-muted">
              {totals.pages >= MUSHAF_PAGES ? "Completed this Ramadan." : `${totals.pagesPerDay} pages a day finishes it by day ${ramadan.length}.`}
            </p>
          </Card>

          <Card aria-labelledby="taraweeh-title">
            <h2 id="taraweeh-title" className="text-lg font-semibold tracking-tight">Taraweeh</h2>
            <p className="mt-3"><span className="text-4xl font-semibold tracking-tight">{totals.taraweeh}</span> <span className="text-muted">{totals.taraweeh === 1 ? "night" : "nights"}{totals.elapsed > 0 && ` of ${totals.elapsed}`}</span></p>
          </Card>
        </div>
      </div>

      <Card aria-label="Ramadan dates" className="grid items-end gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm text-muted">
          First day of fasting
          <input
            id="ramadan-start" type="date" value={ramadan.start}
            onChange={(e) => e.target.value && setRamadan({ ...ramadan, start: e.target.value })}
            className="min-h-12 w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-base text-ink"
          />
        </label>
        <div className="grid gap-2 text-sm text-muted">
          Length of the month
          <Segmented
            label="Length of the month" value={String(ramadan.length) as "29" | "30"}
            options={[{ value: "29", label: "29 days" }, { value: "30", label: "30 days" }]}
            onChange={(v) => setRamadan({ ...ramadan, length: v === "29" ? 29 : 30 })}
          />
        </div>
      </Card>
    </div>
  );
}
