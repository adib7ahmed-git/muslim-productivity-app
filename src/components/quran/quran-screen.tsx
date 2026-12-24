"use client";

import { DayBars } from "@/components/progress/day-bars";
import { WeekStrip } from "@/components/today/week-strip";
import { Columns, cx, Figures, Group, inset, PageHeader, ProgressBar, Row, Section } from "@/components/ui";
import { daysUpTo, formatDate, longDate } from "@/lib/dates";
import { MUSHAF_PAGES } from "@/lib/progress";
import { quranTargetOn, streak, trackedFrom, tracks } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { PageCounter, pageWord, QuranTarget } from "./quran-section";

/** Reading, and how it adds up. Everything here is counted from the pages that were recorded. */
export function QuranScreen() {
  const { data, today, selected } = useAppState();
  const from = trackedFrom(data, today), days = daysUpTo(today, 14);
  const pages = (date: string) => data.logs[date]?.pages ?? 0;
  const total = Object.values(data.logs).reduce((n, log) => n + log.pages, 0);
  const run = streak(tracks(data).practices.find((p) => p.id === "quran")!, today, from);
  const through = total % MUSHAF_PAGES, times = Math.floor(total / MUSHAF_PAGES);
  const top = Math.max(...days.map(pages), quranTargetOn(data, today), 1);

  return (
    <>
      <PageHeader title="Quran" aside={<WeekStrip className="w-full @3xl:w-auto" />}>
        <p>{selected === today ? "Pages read today" : `Pages read on ${longDate(selected)}`}</p>
      </PageHeader>
      <Columns
        className="mt-6"
        main={<>
          <Group className="divide-y divide-line">
            <PageCounter key={selected} />
            {selected === today && <Row label="Daily target" hint="Days that have passed keep the target they had" tight><QuranTarget bare /></Row>}
          </Group>
          <Section id="reading" title="Two weeks of reading">
            <Group className={cx(inset, "py-5")}>
              <DayBars
                label="Pages by day" days={days} from={from} today={today} top={top} ticks={[top, 0]}
                value={pages} say={(d) => `${pages(d)} ${pageWord(pages(d))}`}
              />
            </Group>
          </Section>
        </>}
        side={<>
          <Section id="mushaf" title="Through the mushaf" aside={times > 0 && `${times} complete`}>
            <Group className={cx(inset, "py-4")}>
              <p><span className="text-title">{through}</span> <span className="ml-1 text-muted">of {MUSHAF_PAGES} pages</span></p>
              <ProgressBar value={through} max={MUSHAF_PAGES} label="Pages through the mushaf" className="mt-3" />
              <p className="mt-3 text-support text-muted">Counted from every page recorded since {formatDate(from, { day: "numeric", month: "long", year: "numeric" })}.</p>
            </Group>
          </Section>
          <Section id="quran-run" title="Target reached">
            <Group className={cx(inset, "py-4")}>
              <Figures className="@2xl:grid-flow-row @2xl:grid-cols-2" items={[{ label: run.current === 1 ? "day in a row" : "days in a row", value: run.current }, { label: "best run", value: run.best }]} />
            </Group>
          </Section>
        </>}
      />
    </>
  );
}
