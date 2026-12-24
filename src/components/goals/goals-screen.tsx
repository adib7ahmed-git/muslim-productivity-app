"use client";

import Link from "next/link";
import { useState } from "react";
import { AddHabit } from "@/components/habits/add-habit";
import { HabitTable } from "@/components/habits/habit-table";
import { PROGRESS } from "@/components/shell/nav";
import { Button, CheckRow, EditToggle, Empty, Group, Notice, PageHeader, Row, Section, Segmented, useToast } from "@/components/ui";
import { addDays } from "@/lib/dates";
import { habitsOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";
import { Aims } from "./aims";
import { DailyGoals } from "./daily-goals";

type Day = "yesterday" | "today" | "tomorrow";
const OFFSET: Record<Day, number> = { yesterday: -1, today: 0, tomorrow: 1 };

export function GoalsScreen() {
  const { today, goals, setGoals } = useAppState();
  const toast = useToast();
  const [day, setDay] = useState<Day>("today");
  const date = addDays(today, OFFSET[day]);
  // Two weeks back at most, so an old list never becomes a pile of leftovers.
  const open = goals.filter((g) => !g.done && g.date < today && g.date >= addDays(today, -14));

  function bringToToday() {
    const was = new Map(open.map((g) => [g.id, g.date]));
    setGoals((all) => all.map((g) => (was.has(g.id) ? { ...g, date: today } : g)));
    toast(open.length === 1 ? "One goal moved to today" : `${open.length} goals moved to today`, () => setGoals((all) => all.map((g) => ({ ...g, date: was.get(g.id) ?? g.date }))));
  }

  return (
    <div className="relative mx-auto max-w-2xl">
      <Link href={PROGRESS.href} aria-label={PROGRESS.label} className="absolute -right-2.5 -top-1 grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-ink md:hidden">
        <PROGRESS.icon size={22} strokeWidth={1.8} aria-hidden />
      </Link>
      <PageHeader
        title="Goals"
        aside={<Segmented className="w-full @2xl:w-80" label="Day" value={day} onChange={setDay} options={[{ value: "yesterday", label: "Yesterday" }, { value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} />}
      />
      <div className="mt-6 grid grid-cols-1 gap-section">
        <div className="min-w-0">
          <DailyGoals key={date} date={date} title={day === "today" ? "Goals for today" : day === "tomorrow" ? "Goals for tomorrow" : "Goals for yesterday"} />
          {day === "today" && open.length > 0 && (
            <Notice tone="quiet" className="mt-3" action={<Button tone="quiet" className="bg-raised" onClick={bringToToday}>Bring to today</Button>}>
              {open.length === 1 ? "One goal is" : `${open.length} goals are`} still open from earlier.
            </Notice>
          )}
        </div>
        <Habits />
        <Aims />
      </div>
    </div>
  );
}

/** Today's habits to tick. The week, and changing them, is behind "Edit". */
function Habits() {
  const { data, today, habits, logFor, updateLog } = useAppState();
  const [editing, setEditing] = useState(false);
  const mine = habits.filter((h) => h.kind === "personal" && !h.until);
  const due = habitsOn(data, today, "personal"), done = logFor(today).habits;
  return (
    <Section id="habits" title="Habits" aside={mine.length > 0 && <EditToggle on={editing} onChange={setEditing} what="habits" />}>
      <Group className="divide-y divide-line overflow-hidden">
        {mine.length === 0 && <Empty>Habits repeat, so you only add them once. Choose something small enough for a difficult day.</Empty>}
        {editing ? <HabitTable kind="personal" /> : (
          <>
            {due.map((h) => <CheckRow key={h.id} on={Boolean(done?.[h.id])} onChange={(v) => updateLog(today, (l) => ({ habits: { ...l.habits, [h.id]: v } }))}>{h.title}</CheckRow>)}
            {/* Still listed on the days it rests, so that nothing seems to have gone. */}
            {mine.filter((h) => !due.includes(h)).map((h) => <Row key={h.id} label={<span className="text-muted">{h.title}</span>} tight><span className="shrink-0 text-support text-muted">Not today</span></Row>)}
          </>
        )}
        <AddHabit kind="personal" placeholder="Add a habit" />
      </Group>
    </Section>
  );
}
