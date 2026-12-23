"use client";

import Link from "next/link";
import { CheckRow, Empty, Section } from "@/components/ui";
import { dhikrOn, habitsOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

/** Dhikr and habits for the selected day, as one short checklist. */
export function PracticeList() {
  const { data, selected, logFor, updateLog } = useAppState();
  const log = logFor(selected);
  const dhikr = dhikrOn(data, selected), habits = habitsOn(data, selected);

  return (
    <Section id="practices" title="Dhikr and habits" aside={dhikr.length > 0 && <Link href="/worship" className="inline-flex min-h-7 items-center font-medium text-accent">Open counter</Link>}>
      {dhikr.length + habits.length === 0 ? (
        <Empty action={<div className="flex flex-wrap gap-x-5 font-medium text-accent"><Link href="/worship" className="inline-flex min-h-11 items-center">Add dhikr or a sunnah</Link><Link href="/goals" className="inline-flex min-h-11 items-center">Add a habit</Link></div>}>
          Small, regular practices go here. One is enough to begin with.
        </Empty>
      ) : (
        <ul className="-my-1">
          {dhikr.map((d) => {
            const count = log.dhikr?.[d.id] ?? 0, on = count >= d.target;
            return (
              <li key={d.id}>
                <CheckRow on={on} note={on ? undefined : `${count} of ${d.target}`} onChange={(v) => updateLog(selected, (l) => ({ dhikr: { ...l.dhikr, [d.id]: v ? d.target : 0 } }))}>
                  {d.label}
                </CheckRow>
              </li>
            );
          })}
          {habits.map((h) => (
            <li key={h.id}>
              <CheckRow on={Boolean(log.habits?.[h.id])} onChange={(v) => updateLog(selected, (l) => ({ habits: { ...l.habits, [h.id]: v } }))}>{h.title}</CheckRow>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
