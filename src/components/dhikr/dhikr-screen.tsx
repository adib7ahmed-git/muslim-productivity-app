"use client";

import { useState } from "react";
import { Minus, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { WeekStrip } from "@/components/today/week-strip";
import { AddRow, Button, Check, Columns, cx, Dot, Empty, Field, Group, Input, Menu, PageHeader, Panel, Ring, Row, Section, Sheet, SheetActions, SourceLink, useToast } from "@/components/ui";
import { DHIKR, sourceOf } from "@/lib/content";
import { longDate } from "@/lib/dates";
import { dhikrOn } from "@/lib/tracking";
import type { Dhikr } from "@/lib/types";
import { useAppState } from "@/state/app-state";

const MOST = 1_000_000;

/** One dhikr at a time, large enough to count without looking, with the day's others beside it. */
export function DhikrScreen() {
  const { data, today, selected, logFor, updateLog, addDhikr, updateDhikr } = useAppState();
  const toast = useToast();
  const [picked, setPicked] = useState<string | null>(null);
  const [editing, setEditing] = useState<Dhikr | null>(null);
  const counts = logFor(selected).dhikr ?? {};
  const list = dhikrOn(data, selected);
  const n = (d: Dhikr) => counts[d.id] ?? 0;
  const current = list.find((d) => d.id === picked) ?? list.find((d) => n(d) < d.target) ?? list[0];
  const unused = DHIKR.filter((p) => !data.dhikr.some((d) => d.id === p.id && !d.until));

  const set = (id: string, change: (n: number) => number) => updateLog(selected, (l) => ({ dhikr: { ...l.dhikr, [id]: Math.min(Math.max(change(l.dhikr?.[id] ?? 0), 0), MOST) } }));
  function count(d: Dhikr) {
    setPicked(d.id);
    set(d.id, (x) => x + 1);
    // A short buzz at the target, on phones that allow it, for eyes that are closed.
    if (n(d) + 1 === d.target) navigator.vibrate?.(60);
  }
  function remove(d: Dhikr) {
    updateDhikr(d.id, { until: today });
    toast(`Removed ${d.label}. Past days are kept.`, () => updateDhikr(d.id, { until: undefined }));
  }

  return (
    <>
      <PageHeader title="Dhikr" aside={<WeekStrip className="w-full @3xl:w-auto" />}>
        <p>{selected === today ? "Today" : longDate(selected)}: {list.filter((d) => n(d) >= d.target).length} of {list.length} complete</p>
      </PageHeader>

      <Columns
        className="mt-6"
        main={current ? <Counter key={current.id} dhikr={current} n={n(current)} count={() => count(current)} back={() => { setPicked(current.id); set(current.id, (x) => x - 1); }} reset={() => {
          const was = n(current);
          setPicked(current.id);
          set(current.id, () => 0);
          toast(`${current.label} is back to 0`, () => set(current.id, () => was));
        }} /> : (
          <Group><Empty>{unused.length > 0 ? "Choose a dhikr from the list and count it here, one tap at a time." : "No dhikr was being kept on this day. You can add one from the list."}</Empty></Group>
        )}
        side={
          <Section id="dhikr" title={selected === today ? "Kept today" : "Kept that day"}>
            <Group className="divide-y divide-line">
              {list.map((d) => (
                <div key={d.id} className={cx("flex items-center pr-1.5 first:rounded-t-group", d === current && "bg-accent-soft")}>
                  <button
                    type="button" aria-pressed={d === current} onClick={() => setPicked(d.id)}
                    className="group flex min-h-row min-w-0 flex-1 items-center gap-3 rounded-control py-2 pl-4 text-left focus-visible:-outline-offset-2 sm:pl-5"
                  >
                    <Check on={n(d) >= d.target} />
                    <span className="min-w-0 flex-1 break-words">{d.label}</span>
                    <span className="shrink-0 text-support tabular-nums text-muted">{n(d)} of {d.target}</span>
                  </button>
                  {/* One that has ended stays on the days it was kept, where there is nothing left to change. */}
                  {!d.until && (
                    <Menu
                      label={`More for ${d.label}`}
                      items={[{ label: "Change target", icon: Pencil, onSelect: () => setEditing(d) }, { label: "Remove", icon: Trash2, danger: true, onSelect: () => remove(d) }]}
                    />
                  )}
                </div>
              ))}
              {unused.map(({ id, label, arabic, target, note, source }) => (
                <Row key={id} label={label} hint={`${note}, ${target} times · ${source.label}`} tight>
                  <Button tone="quiet" aria-label={`Add ${label}`} onClick={() => { addDhikr({ id, label, arabic, target }); setPicked(id); }}><Plus size={15} aria-hidden /> Add</Button>
                </Row>
              ))}
              <AddOwn />
            </Group>
          </Section>
        }
      />
      {editing && <EditTarget dhikr={editing} close={() => setEditing(null)} />}
    </>
  );
}

function Counter({ dhikr: d, n, count, back, reset }: { dhikr: Dhikr; n: number; count: () => void; back: () => void; reset: () => void }) {
  const done = n >= d.target, preset = sourceOf(d.id);
  const side = "flex min-h-11 items-center gap-2 rounded-control px-3 text-support text-panel-muted transition-colors hover:bg-panel-fill hover:text-on-panel disabled:pointer-events-none disabled:opacity-40";
  return (
    <Panel aria-label="Counter" className="overflow-hidden">
      <button
        type="button" onClick={count} aria-label={`Count ${d.label}. ${n} of ${d.target}`}
        className="grid w-full select-none justify-items-center gap-5 px-5 pb-6 pt-7 text-center transition-colors hover:bg-panel-fill/40 active:bg-panel-fill focus-visible:-outline-offset-4 sm:pt-10"
      >
        <span className="grid min-w-0 max-w-full justify-items-center gap-1">
          {d.arabic && <span lang="ar" dir="rtl" className="font-arabic text-arabic-large">{d.arabic}</span>}
          <span className="max-w-full break-words text-heading">{d.label}</span>
        </span>
        <Ring percent={(n / d.target) * 100} onPanel stroke={2.5} className="size-44 sm:size-52">
          <span className="grid justify-items-center">
            <span className={cx("font-semibold leading-none tracking-[-0.04em] tabular-nums", n < 1000 ? "text-[4rem]" : "text-[2.5rem]")}>{n}</span>
            <span className="mt-2 flex items-center gap-2 text-support text-panel-muted">{done ? <><Dot /> Complete</> : `of ${d.target}`}</span>
          </span>
        </Ring>
        <span className="text-support text-panel-muted">Tap anywhere here to count</span>
      </button>
      <div className="flex items-center justify-between gap-2 border-t border-panel-line px-2 py-1 sm:px-4">
        <button type="button" className={side} disabled={n === 0} onClick={back} aria-label={`One fewer ${d.label}`}><Minus size={16} aria-hidden /> One fewer</button>
        <span className="min-w-0 text-center text-meta text-panel-muted max-sm:hidden">{preset ? <>{preset.note} · <SourceLink {...preset.source} /></> : "Your own"}</span>
        <button type="button" className={side} disabled={n === 0} onClick={reset}><RotateCcw size={15} aria-hidden /> Start again</button>
      </div>
      {preset && <p className="border-t border-panel-line px-5 py-3 text-center text-meta text-panel-muted sm:hidden">{preset.note} · <SourceLink {...preset.source} /></p>}
    </Panel>
  );
}

function AddOwn() {
  const { addDhikr } = useAppState();
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState("33");
  const goal = Math.round(Number(target));
  function submit() {
    addDhikr({ label: label.trim(), target: Math.min(goal, 100_000) });
    setLabel("");
    setTarget("33");
  }
  return (
    <AddRow id="dhikr-label" label="Your own dhikr" placeholder="Add your own" maxLength={60} value={label} onChange={setLabel} onSubmit={submit} disabled={!(goal >= 1)}>
      <Field label="How many times"><Input id="dhikr-target" type="number" inputMode="numeric" min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
    </AddRow>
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
    <Sheet title={dhikr.label} onClose={close}>
      <form onSubmit={submit}>
        <Field label="Times a day, from today"><Input type="number" inputMode="numeric" required min={1} max={100000} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        <SheetActions>
          <Button tone="quiet" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={!(goal >= 1)}>Save</Button>
        </SheetActions>
      </form>
    </Sheet>
  );
}
