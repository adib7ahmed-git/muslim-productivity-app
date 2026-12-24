"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AddHabit } from "@/components/habits/add-habit";
import { HabitTable } from "@/components/habits/habit-table";
import { DayHeader } from "@/components/today/day-header";
import { cx, Button, CheckRow, Empty, Group, Panel, Row, Section, textAction } from "@/components/ui";
import { SUNNAH } from "@/lib/content";
import { habitsOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { usePrayerTimes } from "@/state/use-prayer-times";
import { PrayerHeading, PrayerPlace } from "./prayer-panel";
import { PrayerTable } from "./prayer-row";

/** The five prayers of one day, and the sunnah kept beside them. How they add up is on Progress. */
export function PrayerScreen() {
  const { selected } = useAppState();
  const prayer = usePrayerTimes();
  return (
    <div className="mx-auto max-w-2xl">
      <DayHeader title="Prayer" />
      <Panel key={selected} aria-label="Five daily prayers" className="mt-6 overflow-hidden pt-5">
        <div className="px-5 pb-5 sm:px-6"><PrayerHeading {...prayer} /></div>
        <PrayerTable {...prayer} />
        <PrayerPlace {...prayer} sunrise />
      </Panel>
      <Sunnah />
    </div>
  );
}

function Sunnah() {
  const { data, selected, logFor, updateLog, habits, addHabit } = useAppState();
  const [editing, setEditing] = useState(false);
  const log = logFor(selected), kept = habitsOn(data, selected, "sunnah");
  const active = habits.filter((h) => h.kind === "sunnah" && !h.until);
  const unused = SUNNAH.filter((p) => !active.some((h) => h.id === p.id));

  return (
    <Section id="sunnah" title="Sunnah" className="mt-section" aside={<button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className={cx(textAction, "-mr-3 px-3")}>{editing ? "Done" : "Edit"}<span className="sr-only">{editing ? " editing" : " sunnah habits"}</span></button>}>
      <Group className="divide-y divide-line overflow-hidden">
        {editing ? (
          <>
            <HabitTable kind="sunnah" />
            {unused.map(({ id, title, note, source }) => (
              <Row key={id} label={title} hint={`${note} · ${source.label}`} tight>
                <Button tone="quiet" aria-label={`Add ${title}`} onClick={() => addHabit({ id, title, kind: "sunnah" })}><Plus size={15} aria-hidden /> Add</Button>
              </Row>
            ))}
            <AddHabit kind="sunnah" placeholder="Add your own" />
          </>
        ) : kept.length > 0 ? kept.map((h) => (
          <CheckRow key={h.id} on={Boolean(log.habits?.[h.id])} onChange={(v) => updateLog(selected, (l) => ({ habits: { ...l.habits, [h.id]: v } }))}>{h.title}</CheckRow>
        )) : (
          <Empty action={<Button tone="quiet" onClick={() => setEditing(true)}>Choose one</Button>}>One small prayer beyond the five, once you are ready for it.</Empty>
        )}
      </Group>
    </Section>
  );
}
