"use client";

import { useState } from "react";
import { Minus, Pencil, Plus, X } from "lucide-react";
import { Button, cx, Empty, fieldClass, IconButton, ProgressBar, Section, UndoBar } from "@/components/ui";
import { addDays, formatDate } from "@/lib/dates";
import type { Aim } from "@/lib/types";
import { useAppState } from "@/state/app-state";

/** The furthest a date can be set, in days. Keeps out a year typed with a digit too many. */
export const FAR = 7300;

/** Longer goals, reached in counted steps. */
export function Aims() {
  const { today, aims, addAim, updateAim, setAims } = useAppState();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("10");
  const [due, setDue] = useState("");
  const [removed, setRemoved] = useState<{ aim: Aim; index: number } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const steps = Math.round(Number(target));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !(steps >= 1)) return;
    addAim({ title: title.trim(), target: Math.min(steps, 100_000), due: due || undefined });
    setTitle("");
    setTarget("10");
    setDue("");
  }

  return (
    <Section id="aims" title="Long-term goals">
      {aims.length === 0 ? <Empty>Something bigger, counted in steps: 12 books, 30 verses, 50 kilometres.</Empty> : (
        <ul className="grid grid-cols-1 gap-6">
          {aims.map((aim) => (
            <li key={aim.id}>
              <div className="flex items-start justify-between gap-1">
                <div className="min-w-0 flex-1 pt-1">
                  <p className="break-words font-medium">{aim.title}</p>
                  <p className="text-sm text-muted">
                    {aim.current >= aim.target ? "Reached, alhamdulillah" : `${aim.current} of ${aim.target}`}
                    {aim.due && aim.current < aim.target && `, by ${formatDate(aim.due, { day: "numeric", month: "short", year: "numeric" })}`}
                  </p>
                </div>
                <IconButton aria-label={`Edit ${aim.title}`} aria-expanded={editing === aim.id} onClick={() => setEditing(editing === aim.id ? null : aim.id)}><Pencil size={16} aria-hidden /></IconButton>
                <IconButton aria-label={`Delete ${aim.title}`} className="-mr-2" onClick={() => { setRemoved({ aim, index: aims.indexOf(aim) }); setAims(aims.filter((a) => a.id !== aim.id)); }}><X size={17} aria-hidden /></IconButton>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="flex-1"><ProgressBar value={aim.current} max={aim.target} label={aim.title} /></div>
                <IconButton aria-label={`One step back on ${aim.title}`} disabled={aim.current === 0} onClick={() => updateAim(aim.id, { current: aim.current - 1 })}><Minus size={17} aria-hidden /></IconButton>
                <IconButton aria-label={`One step forward on ${aim.title}`} disabled={aim.current >= aim.target} onClick={() => updateAim(aim.id, { current: aim.current + 1 })} className="bg-sunken text-ink"><Plus size={17} aria-hidden /></IconButton>
              </div>
              {editing === aim.id && <EditAim aim={aim} close={() => setEditing(null)} />}
            </li>
          ))}
        </ul>
      )}
      {removed && <UndoBar text={`Deleted “${removed.aim.title}”`} onUndo={() => { setAims(aims.toSpliced(removed.index, 0, removed.aim)); setRemoved(null); }} />}

      <form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-2">
        <div className="col-span-2 flex gap-2">
          <input id="aim-title" aria-label="New long-term goal" placeholder="Add a long-term goal" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className={cx(fieldClass, "flex-1")} />
          <Button type="submit" disabled={!title.trim() || !(steps >= 1)}><Plus size={16} aria-hidden /> Add</Button>
        </div>
        {title && (
          <>
            <label className="grid gap-1.5 text-sm text-muted">Number of steps<input id="aim-target" type="number" inputMode="numeric" min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} className={fieldClass} /></label>
            <label className="grid gap-1.5 text-sm text-muted">Finish by (optional)<input id="aim-due" type="date" min={today} max={addDays(today, FAR)} value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} /></label>
          </>
        )}
      </form>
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
    <form onSubmit={submit} aria-label={`Edit ${aim.title}`} className="mt-2 grid grid-cols-2 gap-3">
      <label className="col-span-2 grid gap-1.5 text-sm text-muted">Name<input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className={fieldClass} /></label>
      <label className="grid gap-1.5 text-sm text-muted">Steps done<input type="number" inputMode="numeric" required min={0} max={100000} value={current} onChange={(e) => setCurrent(e.target.value)} className={fieldClass} /></label>
      <label className="grid gap-1.5 text-sm text-muted">Number of steps<input type="number" inputMode="numeric" required min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} className={fieldClass} /></label>
      <label className="col-span-2 grid gap-1.5 text-sm text-muted">Finish by (optional)<input type="date" min={aim.due && aim.due < today ? aim.due : today} max={addDays(today, FAR)} value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} /></label>
      <div className="col-span-2 flex gap-2">
        <Button type="submit" disabled={!valid}>Save</Button>
        <Button tone="quiet" onClick={close}>Cancel</Button>
      </div>
    </form>
  );
}
