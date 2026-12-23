"use client";

import { useState } from "react";
import { Check, Flag, Plus, Trash2 } from "lucide-react";
import { Card, cx, IconButton } from "@/components/ui";
import { addDays, formatDate } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import type { Goal, Priority } from "@/state/sample-data";

const ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const LABEL: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };
const field = "min-h-11 min-w-0 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm";

export function GoalsCard() {
  const { today, selected, goals, addGoal, updateGoal, setGoals } = useAppState();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [deadline, setDeadline] = useState("");
  const [removed, setRemoved] = useState<{ goal: Goal; index: number } | null>(null);

  const shown = goals
    .filter((g) => g.date === selected)
    .sort((a, b) => Number(a.done) - Number(b.done) || ORDER[a.priority] - ORDER[b.priority]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({ title: title.trim(), date: selected, priority, deadline: deadline || undefined });
    setTitle("");
    setDeadline("");
  }

  function remove(goal: Goal) {
    setRemoved({ goal, index: goals.indexOf(goal) });
    setGoals(goals.filter((g) => g.id !== goal.id));
  }

  function undo() {
    if (removed) setGoals(goals.toSpliced(removed.index, 0, removed.goal));
    setRemoved(null);
  }

  return (
    <Card aria-labelledby="goals-title" className="self-start">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="goals-title" className="text-lg font-semibold tracking-tight">Goals</h2>
        {shown.length > 0 && <p className="text-sm text-muted">{shown.filter((g) => g.done).length} of {shown.length} done</p>}
      </div>

      <ul className="mt-3 divide-y divide-line">
        {shown.map((goal) => (
          <li key={goal.id} className="flex items-center gap-1 py-1.5">
            <button
              type="button" role="checkbox" aria-checked={goal.done} aria-label={goal.title}
              onClick={() => updateGoal(goal.id, { done: !goal.done })}
              className="group grid size-11 shrink-0 place-items-center"
            >
              <span className="grid size-6 place-items-center rounded-full border border-muted text-transparent transition-colors group-hover:border-accent group-aria-checked:border-accent group-aria-checked:bg-accent group-aria-checked:text-on-accent">
                <Check size={14} strokeWidth={3} aria-hidden />
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <input
                aria-label="Goal title" value={goal.title}
                onChange={(e) => updateGoal(goal.id, { title: e.target.value })}
                className={cx("w-full truncate rounded bg-transparent text-base sm:text-[15px]", goal.done && "text-muted line-through")}
              />
              {!goal.done && (goal.priority === "high" || goal.deadline) && (
                <p className="flex flex-wrap items-center gap-x-3 text-[13px] text-muted">
                  {goal.priority === "high" && <span className="flex items-center gap-1 font-medium text-ink"><Flag size={12} aria-hidden /> {LABEL.high}</span>}
                  {goal.deadline && <span>Due {dueLabel(goal.deadline, today)}</span>}
                </p>
              )}
            </div>
            <IconButton aria-label={`Delete ${goal.title}`} onClick={() => remove(goal)}><Trash2 size={16} aria-hidden /></IconButton>
          </li>
        ))}
        {shown.length === 0 && <li className="py-6 text-muted">No goals for this day. Add one below.</li>}
      </ul>

      {removed && (
        <p role="status" className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-sunken px-4 text-sm">
          <span className="truncate">Deleted “{removed.goal.title}”</span>
          <button type="button" onClick={undo} className="min-h-11 font-medium text-accent">Undo</button>
        </p>
      )}

      <form onSubmit={submit} className="grid grid-cols-2 gap-2 pt-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input id="goal-title" aria-label="New goal" placeholder="Add a goal" value={title} onChange={(e) => setTitle(e.target.value)} className={cx(field, "col-span-2 sm:col-span-1")} />
        <button type="submit" disabled={!title.trim()} className="order-last col-span-2 flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent transition-opacity disabled:opacity-40 sm:order-none sm:col-span-1">
          <Plus size={16} aria-hidden /> Add
        </button>
        {title && (
          <div className="col-span-2 grid grid-cols-2 gap-2">
            <select id="goal-priority" aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={field}>
              {Object.entries(LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <input id="goal-deadline" type="date" aria-label="Deadline (optional)" min={selected} value={deadline} onChange={(e) => setDeadline(e.target.value)} className={field} />
          </div>
        )}
      </form>
    </Card>
  );
}

function dueLabel(deadline: string, today: string) {
  if (deadline === today) return "today";
  if (deadline === addDays(today, 1)) return "tomorrow";
  return formatDate(deadline, { day: "numeric", month: "short" });
}
