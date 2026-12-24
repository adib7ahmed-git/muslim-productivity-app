"use client";

import { useState } from "react";
import { Flag, Pencil, Trash2 } from "lucide-react";
import { AddRow, Button, Check, cx, Empty, Field, Group, Input, Menu, Section, Segmented, Select, Sheet, SheetActions, useToast } from "@/components/ui";
import { addDays, formatDate, type DateKey } from "@/lib/dates";
import type { Goal, Priority } from "@/lib/types";
import { useAppState } from "@/state/app-state";
import { FAR } from "./aims";

const ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const LABEL: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };
const MAX_TITLE = 200;

export function DailyGoals({ date, title: heading }: { date: DateKey; title: string }) {
  const { today, goals, addGoal, updateGoal, setGoals } = useAppState();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [deadline, setDeadline] = useState("");
  const [editing, setEditing] = useState<Goal | null>(null);

  const shown = goals
    .filter((g) => g.date === date)
    .sort((a, b) => Number(a.done) - Number(b.done) || ORDER[a.priority] - ORDER[b.priority]);

  function submit() {
    addGoal({ title: title.trim(), date, priority, deadline: deadline || undefined });
    setTitle("");
    setDeadline("");
  }

  function remove(goal: Goal) {
    const index = goals.indexOf(goal);
    setGoals((all) => all.filter((g) => g.id !== goal.id));
    toast(`Deleted “${goal.title}”`, () => setGoals((all) => all.toSpliced(index, 0, goal)));
  }

  return (
    <Section id="goals" title={heading} aside={shown.length > 0 && `${shown.filter((g) => g.done).length} of ${shown.length} done`}>
      <Group className="divide-y divide-line">
        {shown.length === 0 ? <Empty>Nothing planned for this day yet. What would make it feel well spent?</Empty> : (
          <ul className="divide-y divide-line">
            {shown.map((goal) => (
              <li key={goal.id} className="flex min-h-row items-center pl-1.5 pr-1.5 sm:pl-2.5 sm:pr-2.5">
                <button
                  type="button" role="checkbox" aria-checked={goal.done} aria-label={goal.title}
                  onClick={() => updateGoal(goal.id, { done: !goal.done })}
                  className="group grid size-11 shrink-0 place-items-center self-start rounded-control transition-transform active:scale-90 max-lg:mt-1"
                >
                  <Check on={goal.done} />
                </button>
                <div className="min-w-0 flex-1 py-1.5 pl-0.5">
                  <GoalTitle goal={goal} />
                  {!goal.done && (goal.priority === "high" || goal.deadline) && (
                    <p className="flex flex-wrap items-center gap-x-3 px-1 pb-1 text-support text-muted">
                      {goal.priority === "high" && <span className="flex items-center gap-1.5 text-warning"><Flag size={13} aria-hidden /> {LABEL.high}</span>}
                      {goal.deadline && <span>{dueLabel(goal.deadline, today)}</span>}
                    </p>
                  )}
                </div>
                <Menu
                  label={`More for ${goal.title}`}
                  items={[{ label: "Edit", icon: Pencil, onSelect: () => setEditing(goal) }, { label: "Delete", icon: Trash2, danger: true, onSelect: () => remove(goal) }]}
                />
              </li>
            ))}
          </ul>
        )}
        <AddRow id="goal-title" label="New goal" placeholder="Add a goal" maxLength={MAX_TITLE} value={title} onChange={setTitle} onSubmit={submit}>
          <div className="grid grid-cols-1 gap-2 min-[22.5rem]:grid-cols-2">
            <Select id="goal-priority" aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {Object.entries(LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Input id="goal-deadline" type="date" aria-label="Deadline (optional)" min={date} max={addDays(today, FAR)} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
        </AddRow>
      </Group>
      {editing && <EditGoal goal={editing} close={() => setEditing(null)} />}
    </Section>
  );
}

/** Edited in place. Left empty, it goes back to what it was. */
function GoalTitle({ goal }: { goal: Goal }) {
  const { updateGoal } = useAppState();
  const [empty, setEmpty] = useState(false);
  return (
    <textarea
      aria-label="Goal title" rows={1} maxLength={MAX_TITLE} value={empty ? "" : goal.title} enterKeyHint="done"
      onChange={(e) => {
        const title = e.target.value.replace(/\n/g, " ");
        setEmpty(!title.trim());
        if (title.trim()) updateGoal(goal.id, { title });
      }}
      onBlur={() => setEmpty(false)}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
      className={cx("block w-full resize-none break-words rounded-cell bg-transparent px-1 py-1 leading-snug transition-colors [field-sizing:content]", goal.done && "text-muted")}
    />
  );
}

function EditGoal({ goal, close }: { goal: Goal; close: () => void }) {
  const { today, updateGoal } = useAppState();
  const [title, setTitle] = useState(goal.title);
  const [priority, setPriority] = useState(goal.priority);
  const [deadline, setDeadline] = useState(goal.deadline ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    updateGoal(goal.id, { title: title.trim(), priority, deadline: deadline || undefined });
    close();
  }

  return (
    <Sheet title="Edit goal" onClose={close}>
      <form onSubmit={submit} className="grid gap-5">
        <Field label="Goal"><Input required maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <div className="grid gap-1.5 text-support text-muted">
          Priority
          <Segmented label="Priority" value={priority} onChange={setPriority} options={[{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }]} />
        </div>
        <Field label="Deadline (optional)"><Input type="date" max={addDays(today, FAR)} value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        <SheetActions>
          <Button tone="quiet" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={!title.trim()}>Save</Button>
        </SheetActions>
      </form>
    </Sheet>
  );
}

function dueLabel(deadline: string, today: string) {
  if (deadline === today) return "Due today";
  if (deadline === addDays(today, 1)) return "Due tomorrow";
  if (deadline === addDays(today, -1)) return "Was due yesterday";
  const sameYear = deadline.slice(0, 4) === today.slice(0, 4);
  return `${deadline < today ? "Was due" : "Due"} ${formatDate(deadline, { day: "numeric", month: "short", ...(!sameYear && { year: "numeric" }) })}`;
}
