"use client";

import { useState } from "react";
import { Minus, Pencil, Plus, X } from "lucide-react";
import { Button, cx, Empty, fieldClass, IconButton, Section, SourceLink, UndoBar } from "@/components/ui";
import { DHIKR, sourceOf } from "@/lib/content";
import { dhikrOn } from "@/lib/tracking";
import type { Dhikr } from "@/lib/types";
import { useAppState } from "@/state/app-state";

export function DhikrSection() {
  const { data, selected, today, logFor, updateLog, addDhikr, updateDhikr } = useAppState();
  const [removed, setRemoved] = useState<Dhikr | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState("33");
  const counts = logFor(selected).dhikr ?? {};
  const list = dhikrOn(data, selected);
  const unused = DHIKR.filter((p) => !data.dhikr.some((d) => d.id === p.id && !d.until));
  const goal = Math.round(Number(target));
  const count = (id: string, by: number) => updateLog(selected, (l) => ({ dhikr: { ...l.dhikr, [id]: Math.min(Math.max((l.dhikr?.[id] ?? 0) + by, 0), 1_000_000) } }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim() || !(goal >= 1)) return;
    addDhikr({ label: label.trim(), target: Math.min(goal, 100_000) });
    setLabel("");
    setTarget("33");
  }

  return (
    <Section id="dhikr" title="Dhikr" aside={list.length > 0 && "Tap to count"}>
      {list.length === 0 && <Empty>{unused.length > 0 ? "Choose a dhikr below and count it here, one tap at a time." : "No dhikr was being kept on this day. You can add one below."}</Empty>}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {list.map((d) => {
          const n = counts[d.id] ?? 0, percent = Math.min((n / d.target) * 100, 100), done = n >= d.target;
          const preset = sourceOf(d.id);
          return (
            <li key={d.id} className="overflow-hidden rounded-xl bg-sunken">
              <button
                type="button" onClick={() => count(d.id, 1)} aria-label={`Count ${d.label}. ${n} of ${d.target}`}
                className="relative block w-full px-5 pb-4 pt-5 text-left transition-colors hover:bg-track/50 active:bg-track"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block break-words font-medium">{d.label}</span>
                    {d.arabic && <span lang="ar" dir="rtl" className="mt-1 block w-fit font-arabic text-2xl leading-relaxed">{d.arabic}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    <span key={n} className="block text-[2.25rem] font-semibold leading-none tracking-[-0.04em]">{n}</span>
                    <span className="mt-1 block text-sm text-muted">{done ? "Complete" : `of ${d.target}`}</span>
                  </span>
                </span>
              </button>
              <div aria-hidden className="h-1 bg-track"><div className={cx("h-full transition-[width] duration-300 ease-settle", done ? "bg-gold" : "bg-accent")} style={{ width: `${percent}%` }} /></div>
              <div className="flex items-center justify-between gap-2 pl-5 pr-1 text-sm text-muted">
                <span className="min-w-0 py-2 leading-snug">{preset && "note" in preset ? <>{preset.note} · <SourceLink {...preset.source} /></> : "Your own"}</span>
                <span className="flex shrink-0">
                  <IconButton aria-label={`One fewer ${d.label}`} disabled={n === 0} onClick={() => count(d.id, -1)}><Minus size={16} aria-hidden /></IconButton>
                  {/* One that has ended stays on the days it was kept, where there is nothing left to change. */}
                  {!d.until && <IconButton aria-label={`Change the target of ${d.label}`} aria-expanded={editing === d.id} onClick={() => setEditing(editing === d.id ? null : d.id)}><Pencil size={15} aria-hidden /></IconButton>}
                  {!d.until && <IconButton aria-label={`Remove ${d.label}`} onClick={() => { updateDhikr(d.id, { until: today }); setRemoved(d); }}><X size={16} aria-hidden /></IconButton>}
                </span>
              </div>
              {editing === d.id && <EditTarget dhikr={d} close={() => setEditing(null)} />}
            </li>
          );
        })}
      </ul>
      {removed && <UndoBar text={`Removed ${removed.label}. Past days are kept.`} onUndo={() => { updateDhikr(removed.id, { until: undefined }); setRemoved(null); }} />}

      {unused.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {unused.map(({ id, label: name, arabic, target: t }) => (
            <Button key={id} tone="quiet" onClick={() => { addDhikr({ id, label: name, arabic, target: t }); setRemoved(null); }}><Plus size={15} aria-hidden /> {name}, {t}</Button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
        <input id="dhikr-label" aria-label="Your own dhikr" placeholder="Add your own" maxLength={60} value={label} onChange={(e) => setLabel(e.target.value)} className={cx(fieldClass, "min-w-32 flex-1")} />
        {label && <input id="dhikr-target" type="number" inputMode="numeric" min={1} max={100000} aria-label="How many times" value={target} onChange={(e) => setTarget(e.target.value)} className={cx(fieldClass, "w-24")} />}
        <Button type="submit" disabled={!label.trim() || !(goal >= 1)}><Plus size={16} aria-hidden /> Add</Button>
      </form>
    </Section>
  );
}

/** A new target applies from today; past days are still judged by the one they had. */
function EditTarget({ dhikr, close }: { dhikr: Dhikr; close: () => void }) {
  const { addDhikr } = useAppState();
  const [target, setTarget] = useState(String(dhikr.target));
  const goal = Math.round(Number(target));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!(goal >= 1)) return;
    if (goal !== dhikr.target) addDhikr({ id: dhikr.id, label: dhikr.label, arabic: dhikr.arabic, target: Math.min(goal, 100_000) });
    close();
  }

  return (
    <form onSubmit={submit} aria-label={`Target of ${dhikr.label}`} className="flex flex-wrap items-end gap-2 px-5 pb-4 pt-1">
      <label className="grid gap-1.5 text-sm text-muted">Times a day, from today<input type="number" inputMode="numeric" required min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} className={cx(fieldClass, "w-28")} /></label>
      <Button type="submit" disabled={!(goal >= 1)}>Save</Button>
    </form>
  );
}
