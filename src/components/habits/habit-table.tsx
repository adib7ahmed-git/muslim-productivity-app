"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button, Check, cx, Field, Input, inset, Menu, Sheet, SheetActions, SourceLink, useToast } from "@/components/ui";
import { sourceOf } from "@/lib/content";
import { daysUpTo, formatDate } from "@/lib/dates";
import { streak, tracks, trackedFrom } from "@/lib/tracking";
import type { Habit } from "@/lib/types";
import { useAppState } from "@/state/app-state";
import { chosenDays, DayPicker } from "./add-habit";

/** The same columns for the letters at the top and the checks in each line. */
const line = "grid grid-cols-1 items-center gap-x-6 @2xl:grid-cols-[minmax(0,1fr)_21rem]";
const week = "-mx-2 grid grid-cols-7";

/** Habits by day for the past week. Every box can be ticked, so a missed entry is easy to fill in. */
export function HabitTable({ kind }: { kind: Habit["kind"] }) {
  const { data, today, updateLog, updateHabit } = useAppState();
  const toast = useToast();
  const [editing, setEditing] = useState<Habit | null>(null);
  const habits = data.habits.filter((h) => h.kind === kind && !h.until);
  const days = daysUpTo(today, 7);
  const from = trackedFrom(data, today);
  const all = tracks(data).practices;
  if (habits.length === 0) return null;

  function remove(habit: Habit) {
    updateHabit(habit.id, { until: today });
    toast(`Removed “${habit.title}”. Past days are kept.`, () => updateHabit(habit.id, { until: undefined }));
  }

  return (
    <div className="divide-y divide-line">
      <div aria-hidden className={cx(line, inset, "py-2 text-center text-meta text-muted")}>
        <span className="max-@2xl:hidden" />
        <div className={week}>
          {days.map((d) => <span key={d} className={cx(d === today && "font-semibold text-ink")}>{formatDate(d, { weekday: "narrow" })}</span>)}
        </div>
      </div>
      <ul className="divide-y divide-line">
        {habits.map((habit) => {
          const track = all.find((t) => t.id === habit.id)!;
          const run = streak(track, today, from);
          const preset = sourceOf(habit.id);
          return (
            <li key={habit.id} className={cx(line, inset, "py-2.5")}>
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words">{habit.title}</p>
                  <p className="text-support text-muted">
                    {run.current > 0 ? `${run.current} in a row, best ${run.best}` : run.best > 0 ? `Best run ${run.best}` : "Ready to begin"}
                    {preset && <> · <SourceLink {...preset.source} /></>}
                  </p>
                </div>
                <Menu
                  label={`More for ${habit.title}`} className="max-sm:-mr-2.5"
                  items={[{ label: "Edit", icon: Pencil, onSelect: () => setEditing(habit) }, { label: "Remove", icon: Trash2, danger: true, onSelect: () => remove(habit) }]}
                />
              </div>
              <div className={week}>
                {days.map((date) => {
                  const value = track.on(date), on = value === 1;
                  return (
                    <button
                      key={date} type="button" role="checkbox" aria-checked={on} disabled={value === null}
                      aria-label={`${habit.title}, ${formatDate(date, { weekday: "long" })}`}
                      onClick={() => updateLog(date, (l) => ({ habits: { ...l.habits, [habit.id]: !on } }))}
                      className="group grid h-11 place-items-center rounded-control transition-transform active:scale-90 disabled:cursor-default"
                    >
                      {value === null ? <span className="size-1 rounded-full bg-field" /> : <Check on={on} />}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <EditHabit habit={editing} close={() => setEditing(null)} />}
    </div>
  );
}

/** New days apply from today; past days keep the ones they had. */
function EditHabit({ habit, close }: { habit: Habit; close: () => void }) {
  const { today, addHabit, updateHabit } = useAppState();
  const [title, setTitle] = useState(habit.title);
  const [days, setDays] = useState(habit.days ?? []);
  const suggested = Boolean(sourceOf(habit.id));
  const next = chosenDays(days), changed = String(next ?? "") !== String(chosenDays(habit.days ?? []) ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    if (changed) addHabit({ id: habit.id, kind: habit.kind, title: title.trim(), days: next });
    else updateHabit(habit.id, { title: title.trim() });
    close();
  }

  return (
    <Sheet title={suggested ? habit.title : "Edit habit"} onClose={close}>
      <form onSubmit={submit} className="grid gap-5">
        {!suggested && <Field label="Name"><Input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>}
        <DayPicker id={`edit-${habit.id}`} days={days} onChange={setDays} />
        {changed && habit.since < today && <p className="text-support text-muted">New days apply from today, and the run in a row starts again. Past days are kept.</p>}
        <SheetActions>
          <Button tone="quiet" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={!title.trim()}>Save</Button>
        </SheetActions>
      </form>
    </Sheet>
  );
}
