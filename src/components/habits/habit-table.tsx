"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cx, IconButton, Nuqta, SourceLink, UndoBar } from "@/components/ui";
import { sourceOf } from "@/lib/content";
import { daysUpTo, formatDate } from "@/lib/dates";
import { streak, tracks, trackedFrom } from "@/lib/tracking";
import type { Habit } from "@/lib/types";
import { useAppState } from "@/state/app-state";

/** Habits by day for the past week. Every box can be ticked, so a missed entry is easy to fill in. */
export function HabitTable({ kind }: { kind: Habit["kind"] }) {
  const { data, today, updateLog, updateHabit } = useAppState();
  const [removed, setRemoved] = useState<Habit | null>(null);
  const habits = data.habits.filter((h) => h.kind === kind && !h.until);
  const days = daysUpTo(today, 7);
  const from = trackedFrom(data);
  const all = tracks(data).practices;

  return (
    <>
      <ul className="divide-y divide-line">
        {habits.map((habit) => {
          const track = all.find((t) => t.id === habit.id)!;
          const run = streak(track, today, from);
          const preset = sourceOf(habit.id);
          return (
            <li key={habit.id} className="grid items-center gap-x-6 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{habit.title}</p>
                  <p className="text-sm text-muted">
                    {run.current > 0 ? `${run.current} in a row, best ${run.best}` : run.best > 0 ? `Best run ${run.best}` : "Ready to begin"}
                    {preset && <> · <SourceLink {...preset.source} /></>}
                  </p>
                </div>
                <IconButton aria-label={`Remove ${habit.title}`} onClick={() => { updateHabit(habit.id, { until: today }); setRemoved(habit); }}><X size={17} aria-hidden /></IconButton>
              </div>
              <div className="grid grid-cols-7 max-sm:-mx-1 sm:w-[21rem]">
                {days.map((date) => {
                  const value = track.on(date), on = value === 1;
                  return (
                    <button
                      key={date} type="button" role="checkbox" aria-checked={on} disabled={value === null}
                      aria-label={`${habit.title}, ${formatDate(date, { weekday: "long" })}`}
                      onClick={() => updateLog(date, (l) => ({ habits: { ...l.habits, [habit.id]: !on } }))}
                      className="group grid min-h-14 content-center justify-items-center gap-1 rounded-lg text-[13px] text-muted disabled:cursor-default"
                    >
                      {value === null ? <span className="grid size-6 place-items-center"><span className="size-1 rounded-full bg-field" /></span> : <Nuqta on={on} className="size-6" />}
                      <span className={cx(date === today && "font-semibold text-ink")}>{formatDate(date, { weekday: "narrow" })}</span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {removed && <UndoBar text={`Removed “${removed.title}”. Past days are kept.`} onUndo={() => { updateHabit(removed.id, { until: undefined }); setRemoved(null); }} />}
    </>
  );
}
