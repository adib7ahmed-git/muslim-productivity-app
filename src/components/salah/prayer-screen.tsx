"use client";

import { Plus } from "lucide-react";
import { AddHabit } from "@/components/habits/add-habit";
import { HabitTable } from "@/components/habits/habit-table";
import { Matrix } from "@/components/progress/matrix";
import { WeekStrip } from "@/components/today/week-strip";
import { Button, Columns, cx, Empty, Group, inset, PageHeader, Panel, Row, Section } from "@/components/ui";
import { SUNNAH } from "@/lib/content";
import { daysUpTo, longDate } from "@/lib/dates";
import { PRAYERS } from "@/lib/progress";
import { trackedFrom, tracks, worshipProgress } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { usePrayerTimes } from "@/state/use-prayer-times";
import { PrayerHeading, PrayerPlace } from "./prayer-panel";
import { PrayerTable } from "./prayer-row";

export function PrayerScreen() {
  const { data, today, selected, habits, addHabit } = useAppState();
  const prayer = usePrayerTimes();
  const { done, total } = worshipProgress(data, selected);
  const active = habits.filter((h) => h.kind === "sunnah" && !h.until);
  const unused = SUNNAH.filter((p) => !active.some((h) => h.id === p.id));
  const days = daysUpTo(today, 7), from = trackedFrom(data, today);
  const recorded = days.reduce((n, d) => n + PRAYERS.filter((p) => data.logs[d]?.prayers[p]).length, 0);

  return (
    <>
      <PageHeader title="Prayer" aside={<WeekStrip className="w-full @3xl:w-auto" />}>
        <p>{selected === today ? "Today" : longDate(selected)}: {done} of {total} acts of worship complete</p>
      </PageHeader>

      <Columns
        className="mt-6"
        main={
          <Panel aria-label="Five daily prayers" className="pt-4">
            <div className="px-5 pb-3 sm:px-6"><PrayerHeading {...prayer} /></div>
            <PrayerTable {...prayer} />
            <PrayerPlace {...prayer} />
          </Panel>
        }
        side={
          <Section id="prayer-week" title="This week" aside={`${recorded} recorded`}>
            <Group className={cx(inset, "py-4")}>
              <Matrix tracks={tracks(data).prayers} days={days} today={today} from={from} caption="Each prayer over the past seven days" />
            </Group>
          </Section>
        }
      />

      <Section id="sunnah" title="Sunnah habits" className="mt-section">
        <Group className="divide-y divide-line">
          {active.length === 0 && <Empty>Add one practice you would like to keep, and let it settle before adding the next.</Empty>}
          <HabitTable kind="sunnah" />
          {unused.map(({ id, title, note, source }) => (
            <Row key={id} label={title} hint={`${note} · ${source.label}`} tight>
              <Button tone="quiet" aria-label={`Add ${title}`} onClick={() => addHabit({ id, title, kind: "sunnah" })}><Plus size={15} aria-hidden /> Add</Button>
            </Row>
          ))}
          <AddHabit kind="sunnah" placeholder="Add your own" />
        </Group>
      </Section>
    </>
  );
}
