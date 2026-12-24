"use client";

import { DayHeader } from "@/components/today/day-header";
import { Group, LinkRow, Panel, Row } from "@/components/ui";
import { MUSHAF_PAGES, throughMushaf } from "@/lib/progress";
import { useAppState } from "@/state/app-state";
import { PageCounter, QuranTarget } from "./quran-section";

/** The pages of one day. How they add up is on Progress. */
export function QuranScreen() {
  const { data, today, selected } = useAppState();
  return (
    <div className="mx-auto max-w-2xl">
      <DayHeader title="Quran" />
      <Panel aria-label="Pages of the day" className="mt-6"><PageCounter key={selected} large /></Panel>
      <Group className="mt-6 divide-y divide-line overflow-hidden">
        {selected === today && <Row label="Daily target" tight><QuranTarget bare /></Row>}
        <LinkRow id="reading" title="Your reading so far" note={`${throughMushaf(data.logs).pages} of ${MUSHAF_PAGES} pages`} href="/progress#quran" />
      </Group>
    </div>
  );
}
