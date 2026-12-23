"use client";

import { useState } from "react";
import { Pencil, X } from "lucide-react";
import { Button, cx, fieldClass, IconButton, Nuqta, SourceLink, UndoBar } from "@/components/ui";
import { sourceOf } from "@/lib/content";
import { daysUpTo, formatDate } from "@/lib/dates";
import { streak, tracks, trackedFrom } from "@/lib/tracking";
import type { Habit } from "@/lib/types";
import { useAppState } from "@/state/app-state";
import { chosenDays, DayPicker } from "./add-habit";

/** Habits by day for the past week. Every box can be ticked, so a missed entry is easy to fill in. */
export function HabitTable({ kind }: { kind: Habit["kind"] }) {
  const { data, today, updateLog, updateHabit } = useAppState();
  const [removed, setRemoved] = useState<Habit | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const habits = data.habits.filter((h) => h.kind === kind && !h.until);
  const days = daysUpTo(today, 7);
  const from = trackedFrom(data, today);
  const all = tracks(data).practices;

  return (
    <>
      <ul className="divide-y divide-line">
        {habits.map((habit) => {
          const track = all.find((t) => t.id === habit.id)!;
          const run = streak(track, today, from);
          const preset = sourceOf(habit.id);
          return (
            <li key={habit.id} className="grid grid-cols-1 items-center gap-x-6 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words font-medium">{habit.title}</p>
                  <p className="text-sm text-muted">
                    {run.current > 0 ? `${run.current} in a row, best ${run.best}` : run.best > 0 ? `Best run ${run.best}` : "Ready to begin"}
                    {preset && <> · <SourceLink {...preset.source} /></>}
                  </p>
                </div>
                <div className="flex shrink-0">
                  <IconButton aria-label={`Edit ${habit.title}`} aria-expanded={editing === habit.id} onClick={() => setEditing(editing === habit.id ? null : habit.id)}><Pencil size={16} aria-hidden /></IconButton>
                  <IconButton aria-label={`Remove ${habit.title}`} onClick={() => { updateHabit(habit.id, { until: today }); setRemoved(habit); }}><X size={17} aria-hidden /></IconButton>
                </div>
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
              {editing === habit.id && <EditHabit habit={habit} close={() => setEditing(null)} />}
            </li>
          );
        })}
      </ul>
      {removed && <UndoBar text={`Removed “${removed.title}”. Past days are kept.`} onUndo={() => { updateHabit(removed.id, { until: undefined }); setRemoved(null); }} />}
    </>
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
    <form onSubmit={submit} aria-label={`Edit ${habit.title}`} className="mt-2 grid grid-cols-1 gap-3 pb-2 sm:col-span-2">
      {!suggested && <label className="grid gap-1.5 text-sm text-muted">Name<input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className={fieldClass} /></label>}
      <DayPicker id={`edit-${habit.id}`} days={days} onChange={setDays} />
      {changed && habit.since < today && <p className="text-sm text-muted">New days apply from today, and the run in a row starts again. Past days are kept.</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={!title.trim()}>Save</Button>
        <Button tone="quiet" onClick={close}>Cancel</Button>
      </div>
    </form>
  );
}
