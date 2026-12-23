"use client";

import { useState } from "react";
import { Flag, Pencil, Plus, X } from "lucide-react";
import { Button, cx, Empty, fieldClass, IconButton, Nuqta, Section, UndoBar } from "@/components/ui";
import { addDays, formatDate, type DateKey } from "@/lib/dates";
import type { Goal, Priority } from "@/lib/types";
import { useAppState } from "@/state/app-state";
import { FAR } from "./aims";

const ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const LABEL: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };

const MAX_TITLE = 200;
/** With a mouse, a row's buttons appear when it is pointed at. */
const QUIET = "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100";

export function DailyGoals({ date, title: heading }: { date: DateKey; title: string }) {
  const { today, goals, addGoal, updateGoal, setGoals } = useAppState();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [deadline, setDeadline] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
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
            <li key={goal.id} className="group/row flex items-start gap-2.5">
              <button
                type="button" role="checkbox" aria-checked={goal.done} aria-label={goal.title}
                onClick={() => updateGoal(goal.id, { done: !goal.done })}
                className="group -ml-2.5 mt-0.5 grid size-11 shrink-0 place-items-center"
              >
                <Nuqta on={goal.done} className="size-6" />
              </button>
              <div className="min-w-0 flex-1 py-1.5">
                <GoalTitle goal={goal} />
                {!goal.done && (goal.priority === "high" || goal.deadline) && (
                  <p className="-mt-0.5 flex flex-wrap items-center gap-x-3 pb-1 text-sm text-muted">
                    {goal.priority === "high" && <span className="flex items-center gap-1.5 text-ink"><Flag size={13} aria-hidden /> {LABEL.high}</span>}
                    {goal.deadline && <span>{dueLabel(goal.deadline, today)}</span>}
                  </p>
                )}
                {editing === goal.id && <GoalDetails goal={goal} />}
              </div>
              <IconButton aria-label={`Priority and deadline of ${goal.title}`} aria-expanded={editing === goal.id} onClick={() => setEditing(editing === goal.id ? null : goal.id)} className={cx("-mr-2.5 mt-0.5", editing !== goal.id && QUIET)}>
                <Pencil size={15} aria-hidden />
              </IconButton>
              <IconButton aria-label={`Delete ${goal.title}`} onClick={() => remove(goal)} className={cx("-mr-2 mt-0.5", QUIET)}>
                <X size={17} aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      )}

      {removed && <UndoBar text={`Deleted “${removed.goal.title}”`} onUndo={undo} />}

      <form onSubmit={submit} className="mt-4 grid grid-cols-2 gap-2">
        <div className="col-span-2 flex gap-2">
          <input id="goal-title" aria-label="New goal" placeholder="Add a goal" maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} className={cx(fieldClass, "flex-1")} />
          <Button type="submit" disabled={!title.trim()}><Plus size={16} aria-hidden /> Add</Button>
        </div>
        {title && (
          <>
            <select id="goal-priority" aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={fieldClass}>
              {Object.entries(LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <input id="goal-deadline" type="date" aria-label="Deadline (optional)" min={date} max={addDays(today, FAR)} value={deadline} onChange={(e) => setDeadline(e.target.value)} className={fieldClass} />
          </>
        )}
      </form>
    </Section>
  );
}

/** Edited in place. Left empty, it goes back to what it was. */
function GoalTitle({ goal }: { goal: Goal }) {
  const { updateGoal } = useAppState();
  const [empty, setEmpty] = useState(false);
  return (
    <textarea
      aria-label="Goal title" rows={1} maxLength={MAX_TITLE} value={empty ? "" : goal.title}
      onChange={(e) => {
        const title = e.target.value.replace(/\n/g, " ");
        setEmpty(!title.trim());
        if (title.trim()) updateGoal(goal.id, { title });
      }}
      onBlur={() => setEmpty(false)}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
      className={cx("block min-h-9 w-full resize-none break-words rounded bg-transparent py-1.5 text-base leading-snug transition-colors [field-sizing:content]", goal.done && "text-muted")}
    />
  );
}

function GoalDetails({ goal }: { goal: Goal }) {
  const { today, updateGoal } = useAppState();
  return (
    <div className="grid grid-cols-1 gap-2 pb-2 sm:grid-cols-2">
      <select aria-label="Priority" value={goal.priority} onChange={(e) => updateGoal(goal.id, { priority: e.target.value as Priority })} className={fieldClass}>
        {Object.entries(LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <input
        type="date" aria-label="Deadline (optional)" max={addDays(today, FAR)} defaultValue={goal.deadline ?? ""}
        onBlur={(e) => { if (e.target.validity.valid) updateGoal(goal.id, { deadline: e.target.value || undefined }); }}
        onChange={(e) => { if (e.target.validity.valid && e.target.value >= "2000") updateGoal(goal.id, { deadline: e.target.value }); }}
        className={fieldClass}
      />
    </div>
  );
}

function dueLabel(deadline: string, today: string) {
  if (deadline === today) return "Due today";
  if (deadline === addDays(today, 1)) return "Due tomorrow";
  if (deadline === addDays(today, -1)) return "Was due yesterday";
  const sameYear = deadline.slice(0, 4) === today.slice(0, 4);
  return `${deadline < today ? "Was due" : "Due"} ${formatDate(deadline, { day: "numeric", month: "short", ...(!sameYear && { year: "numeric" }) })}`;
}
