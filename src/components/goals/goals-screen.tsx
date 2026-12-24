"use client";

import { useState } from "react";
import { AddHabit } from "@/components/habits/add-habit";
import { HabitTable } from "@/components/habits/habit-table";
import { Button, Empty, Group, Notice, PageHeader, Section, Segmented, useToast } from "@/components/ui";
import { addDays } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { Aims } from "./aims";
import { DailyGoals } from "./daily-goals";

type Day = "yesterday" | "today" | "tomorrow";
const OFFSET: Record<Day, number> = { yesterday: -1, today: 0, tomorrow: 1 };

export function GoalsScreen() {
  const { today, goals, habits, setGoals } = useAppState();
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
    <>
      <PageHeader
        title="Goals and habits"
        aside={<Segmented className="w-full @2xl:w-80" label="Day" value={day} onChange={setDay} options={[{ value: "yesterday", label: "Yesterday" }, { value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} />}
      >
        <p>A few things that matter, chosen on purpose.</p>
      </PageHeader>

      <div className="mt-6 grid grid-cols-1 items-start gap-section @3xl:mt-8 @3xl:grid-cols-2">
        <div className="min-w-0">
          <DailyGoals key={date} date={date} title={day === "today" ? "Goals for today" : day === "tomorrow" ? "Goals for tomorrow" : "Goals for yesterday"} />
          {day === "today" && open.length > 0 && (
            <Notice tone="quiet" className="mt-3" action={<Button tone="quiet" className="bg-raised" onClick={bringToToday}>Bring to today</Button>}>
              {open.length === 1 ? "One goal is" : `${open.length} goals are`} still open from earlier.
            </Notice>
          )}
        </div>
        <Aims />
      </div>

      <Section id="habits" title="Habits" className="mt-section">
        <Group className="divide-y divide-line">
          {!habits.some((h) => h.kind === "personal" && !h.until) && <Empty>Habits repeat, so you only add them once. Choose something small enough for a difficult day.</Empty>}
          <HabitTable kind="personal" />
          <AddHabit kind="personal" placeholder="Add a habit" />
        </Group>
      </Section>
    </>
  );
}
