"use client";

import Link from "next/link";
import { CheckRow, Empty, Group, Section, textAction } from "@/components/ui";
import { dhikrOn, habitsOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

/** Dhikr and habits for the selected day, as one short checklist. */
export function PracticeList() {
  const { data, selected, logFor, updateLog } = useAppState();
  const log = logFor(selected);
  const dhikr = dhikrOn(data, selected), habits = habitsOn(data, selected);

  return (
    <Section id="practices" title="Dhikr and habits" aside={dhikr.length > 0 && <Link href="/dhikr" className={textAction}>Open counter</Link>}>
      <Group className="divide-y divide-line overflow-hidden">
        {dhikr.length + habits.length === 0 && (
          <Empty action={<div className="flex flex-wrap gap-x-6"><Link href="/dhikr" className={textAction}>Add dhikr</Link><Link href="/prayer" className={textAction}>Add a sunnah</Link><Link href="/goals" className={textAction}>Add a habit</Link></div>}>
            Small, regular practices go here. One is enough to begin with.
          </Empty>
        )}
        {dhikr.map((d) => {
          const count = log.dhikr?.[d.id] ?? 0, on = count >= d.target;
          return (
            <CheckRow key={d.id} on={on} note={on ? undefined : `${count} of ${d.target}`} onChange={(v) => updateLog(selected, (l) => ({ dhikr: { ...l.dhikr, [d.id]: v ? d.target : 0 } }))}>
              {d.label}
            </CheckRow>
          );
        })}
        {habits.map((h) => (
          <CheckRow key={h.id} on={Boolean(log.habits?.[h.id])} onChange={(v) => updateLog(selected, (l) => ({ habits: { ...l.habits, [h.id]: v } }))}>{h.title}</CheckRow>
        ))}
      </Group>
    </Section>
  );
}
