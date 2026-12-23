"use client";

import { useState } from "react";
import { Flag, Plus, X } from "lucide-react";
import { Button, cx, Empty, fieldClass, IconButton, Nuqta, Section, UndoBar } from "@/components/ui";
import { addDays, formatDate, type DateKey } from "@/lib/dates";
import type { Goal, Priority } from "@/lib/types";
import { useAppState } from "@/state/app-state";

const ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const LABEL: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };

export function DailyGoals({ date, title: heading }: { date: DateKey; title: string }) {
  const { today, goals, addGoal, updateGoal, setGoals } = useAppState();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [deadline, setDeadline] = useState("");
  const [removed, setRemoved] = useState<{ goal: Goal; index: number } | null>(null);

  const shown = goals
    .filter((g) => g.date === date)
    .sort((a, b) => Number(a.done) - Number(b.done) || ORDER[a.priority] - ORDER[b.priority]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({ title: title.trim(), date, priority, deadline: deadline || undefined });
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
    <Section id="goals" title={heading} aside={shown.length > 0 && `${shown.filter((g) => g.done).length} of ${shown.length} done`}>
      {shown.length === 0 ? (
        <Empty>Nothing planned for this day yet. What would make it feel well spent?</Empty>
      ) : (
        <ul className="-my-1">
          {shown.map((goal) => (
            <li key={goal.id} className="group/row flex items-center gap-2.5">
              <button
                type="button" role="checkbox" aria-checked={goal.done} aria-label={goal.title}
                onClick={() => updateGoal(goal.id, { done: !goal.done })}
                className="group -ml-2.5 grid size-11 shrink-0 place-items-center"
              >
                <Nuqta on={goal.done} className="size-6" />
              </button>
              <div className="min-w-0 flex-1 py-1.5">
                <input
                  aria-label="Goal title" value={goal.title}
                  onChange={(e) => updateGoal(goal.id, { title: e.target.value })}
                  className={cx("min-h-9 w-full truncate rounded bg-transparent text-base transition-colors", goal.done && "text-muted")}
                />
                {!goal.done && (goal.priority === "high" || goal.deadline) && (
                  <p className="-mt-0.5 flex flex-wrap items-center gap-x-3 pb-1 text-sm text-muted">
                    {goal.priority === "high" && <span className="flex items-center gap-1.5 text-ink"><Flag size={13} aria-hidden /> {LABEL.high}</span>}
                    {goal.deadline && <span>Due {dueLabel(goal.deadline, today)}</span>}
                  </p>
                )}
              </div>
              <IconButton aria-label={`Delete ${goal.title}`} onClick={() => remove(goal)} className="-mr-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100">
                <X size={17} aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      )}

      {removed && <UndoBar text={`Deleted “${removed.goal.title}”`} onUndo={undo} />}

      <form onSubmit={submit} className="mt-4 grid grid-cols-2 gap-2">
        <div className="col-span-2 flex gap-2">
          <input id="goal-title" aria-label="New goal" placeholder="Add a goal" value={title} onChange={(e) => setTitle(e.target.value)} className={cx(fieldClass, "flex-1")} />
          <Button type="submit" disabled={!title.trim()}><Plus size={16} aria-hidden /> Add</Button>
        </div>
        {title && (
          <>
            <select id="goal-priority" aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={fieldClass}>
              {Object.entries(LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <input id="goal-deadline" type="date" aria-label="Deadline (optional)" min={date} value={deadline} onChange={(e) => setDeadline(e.target.value)} className={fieldClass} />
          </>
        )}
      </form>
    </Section>
  );
}

function dueLabel(deadline: string, today: string) {
  if (deadline === today) return "today";
  if (deadline === addDays(today, 1)) return "tomorrow";
  return formatDate(deadline, { day: "numeric", month: "short" });
}
