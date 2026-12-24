"use client";

import { useState } from "react";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { AddRow, Button, cx, Empty, Field, Group, IconButton, Input, inset, Menu, ProgressBar, Section, Sheet, SheetActions, useToast } from "@/components/ui";
import { addDays, formatDate } from "@/lib/dates";
import type { Aim } from "@/lib/types";
import { useAppState } from "@/state/app-state";

/** The furthest a date can be set, in days. Keeps out a year typed with a digit too many. */
export const FAR = 7300;

/** Longer goals, reached in counted steps. */
export function Aims() {
  const { today, aims, addAim, updateAim, setAims } = useAppState();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("10");
  const [due, setDue] = useState("");
  const [editing, setEditing] = useState<Aim | null>(null);
  const steps = Math.round(Number(target));

  function submit() {
    addAim({ title: title.trim(), target: Math.min(steps, 100_000), due: due || undefined });
    setTitle("");
    setTarget("10");
    setDue("");
  }

  function remove(aim: Aim) {
    const index = aims.indexOf(aim);
    setAims((all) => all.filter((a) => a.id !== aim.id));
    toast(`Deleted “${aim.title}”`, () => setAims((all) => all.toSpliced(index, 0, aim)));
  }

  return (
    <Section id="aims" title="Long-term goals">
      <Group className="divide-y divide-line">
        {aims.length === 0 ? <Empty>Something bigger, counted in steps: 12 books, 30 verses, 50 kilometres.</Empty> : (
          <ul className="divide-y divide-line">
            {aims.map((aim) => (
              <li key={aim.id} className={cx(inset, "pb-4 pt-3")}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words">{aim.title}</p>
                    <p className="text-support text-muted">
                      {aim.current >= aim.target ? "Reached, alhamdulillah" : `${aim.current} of ${aim.target}`}
                      {aim.due && aim.current < aim.target && `, by ${formatDate(aim.due, { day: "numeric", month: "short", year: "numeric" })}`}
                    </p>
                  </div>
                  <div className="-mr-2.5 flex shrink-0">
                    <IconButton aria-label={`One step back on ${aim.title}`} disabled={aim.current === 0} onClick={() => updateAim(aim.id, { current: aim.current - 1 })}><Minus size={17} aria-hidden /></IconButton>
                    <IconButton aria-label={`One step forward on ${aim.title}`} disabled={aim.current >= aim.target} onClick={() => updateAim(aim.id, { current: aim.current + 1 })}><Plus size={17} aria-hidden /></IconButton>
                    <Menu
                      label={`More for ${aim.title}`}
                      items={[{ label: "Edit", icon: Pencil, onSelect: () => setEditing(aim) }, { label: "Delete", icon: Trash2, danger: true, onSelect: () => remove(aim) }]}
                    />
                  </div>
                </div>
                <ProgressBar value={aim.current} max={aim.target} label={aim.title} className="mt-2" />
              </li>
            ))}
          </ul>
        )}
        <AddRow id="aim-title" label="New long-term goal" placeholder="Add a long-term goal" maxLength={80} value={title} onChange={setTitle} onSubmit={submit} disabled={!(steps >= 1)}>
          <div className="grid grid-cols-1 gap-3 min-[22.5rem]:grid-cols-2">
            <Field label="Number of steps"><Input id="aim-target" type="number" inputMode="numeric" min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
            <Field label="Finish by (optional)"><Input id="aim-due" type="date" min={today} max={addDays(today, FAR)} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          </div>
        </AddRow>
      </Group>
      {editing && <EditAim aim={editing} close={() => setEditing(null)} />}
    </Section>
  );
}

function EditAim({ aim, close }: { aim: Aim; close: () => void }) {
  const { today, updateAim } = useAppState();
  const [title, setTitle] = useState(aim.title);
  const [current, setCurrent] = useState(String(aim.current));
  const [target, setTarget] = useState(String(aim.target));
  const [due, setDue] = useState(aim.due ?? "");
  const done = Math.round(Number(current)), steps = Math.round(Number(target));
  const valid = Boolean(title.trim()) && steps >= 1 && done >= 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const total = Math.min(steps, 100_000);
    updateAim(aim.id, { title: title.trim(), target: total, current: Math.min(done, total), due: due || undefined });
    close();
  }

  return (
    <Sheet title="Edit long-term goal" onClose={close}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-x-3 gap-y-5">
        <Field label="Name" className="col-span-2"><Input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Steps done"><Input type="number" inputMode="numeric" required min={0} max={100000} value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field label="Number of steps"><Input type="number" inputMode="numeric" required min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        <Field label="Finish by (optional)" className="col-span-2"><Input type="date" min={aim.due && aim.due < today ? aim.due : today} max={addDays(today, FAR)} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <div className="col-span-2">
          <SheetActions>
            <Button tone="quiet" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={!valid}>Save</Button>
          </SheetActions>
        </div>
      </form>
    </Sheet>
  );
}
