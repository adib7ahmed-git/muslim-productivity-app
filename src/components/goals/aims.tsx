"use client";

import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { Button, cx, Empty, fieldClass, IconButton, ProgressBar, Section, UndoBar } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import type { Aim } from "@/lib/types";
import { useAppState } from "@/state/app-state";

/** Longer goals, reached in counted steps. */
export function Aims() {
  const { today, aims, addAim, updateAim, setAims } = useAppState();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("10");
  const [due, setDue] = useState("");
  const [removed, setRemoved] = useState<{ aim: Aim; index: number } | null>(null);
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
        <ul className="grid gap-6">
          {aims.map((aim) => (
            <li key={aim.id}>
              <div className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{aim.title}</p>
                  <p className="text-sm text-muted">
                    {aim.current >= aim.target ? "Reached, alhamdulillah" : `${aim.current} of ${aim.target}`}
                    {aim.due && aim.current < aim.target && `, by ${formatDate(aim.due, { day: "numeric", month: "short", year: "numeric" })}`}
                  </p>
                </div>
                <IconButton aria-label={`One step back on ${aim.title}`} disabled={aim.current === 0} onClick={() => updateAim(aim.id, { current: aim.current - 1 })}><Minus size={17} aria-hidden /></IconButton>
                <IconButton aria-label={`One step forward on ${aim.title}`} disabled={aim.current >= aim.target} onClick={() => updateAim(aim.id, { current: aim.current + 1 })} className="bg-sunken text-ink"><Plus size={17} aria-hidden /></IconButton>
                <IconButton aria-label={`Delete ${aim.title}`} className="-mr-2" onClick={() => { setRemoved({ aim, index: aims.indexOf(aim) }); setAims(aims.filter((a) => a.id !== aim.id)); }}><X size={17} aria-hidden /></IconButton>
              </div>
              <div className="mt-2"><ProgressBar value={aim.current} max={aim.target} label={aim.title} /></div>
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
            <label className="grid gap-1.5 text-sm text-muted">Finish by (optional)<input id="aim-due" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} /></label>
          </>
        )}
      </form>
    </Section>
  );
}
