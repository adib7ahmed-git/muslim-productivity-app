"use client";

import { useState } from "react";
import { AddHabit } from "@/components/habits/add-habit";
import { HabitTable } from "@/components/habits/habit-table";
import { Button, Empty, PageHeader, Section, Segmented } from "@/components/ui";
import { addDays } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { Aims } from "./aims";
import { DailyGoals } from "./daily-goals";

type Day = "yesterday" | "today" | "tomorrow";
const OFFSET: Record<Day, number> = { yesterday: -1, today: 0, tomorrow: 1 };

export function GoalsScreen() {
  const { today, goals, habits, setGoals } = useAppState();
  const [day, setDay] = useState<Day>("today");
  const date = addDays(today, OFFSET[day]);
  // Two weeks back at most, so an old list never becomes a pile of leftovers.
  const open = goals.filter((g) => !g.done && g.date < today && g.date >= addDays(today, -14));

  return (
    <>
      <PageHeader
        title="Goals and habits"
        aside={<div className="w-full sm:w-80"><Segmented label="Day" value={day} onChange={setDay} options={[{ value: "yesterday", label: "Yesterday" }, { value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} /></div>}
      >
        <p>A few things that matter, chosen on purpose.</p>
      </PageHeader>

      <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-12 lg:grid-cols-2">
        <div>
          <DailyGoals key={date} date={date} title={day === "today" ? "Goals for today" : day === "tomorrow" ? "Goals for tomorrow" : "Goals for yesterday"} />
          {day === "today" && open.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft py-3 pl-4 pr-3">
              <p className="text-[15px]">{open.length === 1 ? "One goal is" : `${open.length} goals are`} still open from earlier.</p>
              <Button tone="quiet" onClick={() => setGoals(goals.map((g) => (open.includes(g) ? { ...g, date: today } : g)))}>Bring to today</Button>
            </div>
          )}
        </div>
        <Aims />
      </div>

      <Section id="habits" title="Habits" className="mt-12">
        {!habits.some((h) => h.kind === "personal" && !h.until) && (
          <Empty>Habits repeat, so you only add them once. Choose something small enough for a difficult day.</Empty>
        )}
        <HabitTable kind="personal" />
        <AddHabit kind="personal" placeholder="Add a habit" />
      </Section>
    </>
  );
}
