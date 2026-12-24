"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cx, Dot, Group, IconButton, inset, ProgressBar, Ring, Section, Select } from "@/components/ui";
import { MUSHAF_PAGES } from "@/lib/progress";
import { quranTargetOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

const TARGETS = [1, 2, 4, 5, 10, 15, 20, 21, 25, 40];
export const pageWord = (n: number) => (n === 1 ? "page" : "pages");

export function QuranTarget({ bare }: { bare?: boolean }) {
  const { quranTarget, setQuranTarget } = useAppState();
  return (
    <Select bare={bare} aria-label="Daily Quran target" value={quranTarget} onChange={(e) => setQuranTarget(Number(e.target.value))}>
      {[...new Set([...TARGETS, quranTarget])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n} {pageWord(n)}</option>)}
    </Select>
  );
}

/** Pages read on the selected day: typed, or counted one at a time. `large` is for the page that is about nothing else. */
export function PageCounter({ large }: { large?: boolean }) {
  const { data, selected, logFor, updateLog } = useAppState();
  const { pages } = logFor(selected);
  // A past day keeps the target it had.
  const target = quranTargetOn(data, selected);
  /** What is in the box while it is being typed in, such as nothing at all. */
  const [typed, setTyped] = useState<string | null>(null);
  const within = (n: number) => Math.min(Math.max(Math.round(n) || 0, 0), MUSHAF_PAGES);
  const change = (by: number) => { setTyped(null); updateLog(selected, (log) => ({ pages: within(log.pages + by) })); };

  const box = (className: string) => (
    <input
      id="pages" aria-label="Pages read" type="text" inputMode="numeric" maxLength={3} value={typed ?? pages} enterKeyHint="done" autoComplete="off"
      onChange={(e) => { const text = e.target.value.replace(/\D/g, ""); setTyped(text); updateLog(selected, { pages: within(Number(text)) }); }}
      onFocus={(e) => e.target.select()} onBlur={() => setTyped(null)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      style={{ width: `calc(${Math.max(String(typed ?? pages).length, 1)}ch + 1rem)` }}
      className={cx("min-h-11 min-w-11 rounded-cell bg-transparent px-2 tabular-nums transition-colors", className)}
    />
  );
  const fewer = <IconButton aria-label="One page fewer" tone={large ? "panel" : "quiet"} disabled={pages === 0} onClick={() => change(-1)}><Minus size={large ? 22 : 18} aria-hidden /></IconButton>;
  const more = <IconButton aria-label="One page more" tone={large ? "panel-solid" : "solid"} onClick={() => change(1)}><Plus size={large ? 22 : 18} aria-hidden /></IconButton>;

  if (large) {
    return (
      <div className="flex items-center justify-between gap-2 px-4 py-8 sm:justify-center sm:gap-10 sm:py-10">
        {fewer}
        <Ring percent={(pages / target) * 100} onPanel stroke={2.5} className="size-40 min-[22.5rem]:size-44 sm:size-52">
          <span className="grid justify-items-center">
            {box("text-center text-[3.5rem] font-semibold leading-none tracking-[-0.04em] hover:bg-panel-fill focus:bg-panel-fill")}
            <span className="mt-1 flex items-center gap-2 text-support text-panel-muted">{pages >= target && <Dot />}of {target} {pageWord(target)}</span>
          </span>
        </Ring>
        {more}
      </div>
    );
  }
  return (
    <div className={cx(inset, "py-4")}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-baseline">
          {box("-my-1 -ml-2 text-title hover:bg-fill focus:bg-fill")}
          <span className="text-muted">of {target} {pageWord(target)}</span>
        </p>
        <div className="flex gap-2">{fewer}{more}</div>
      </div>
      <ProgressBar value={pages} max={target} label="Quran pages read" className="mt-3" />
    </div>
  );
}

/** Quran as one part of the day. */
export function QuranSection() {
  const { selected, today } = useAppState();
  return (
    <Section id="quran" title="Quran" aside={selected === today && <label className="-my-3 flex items-center">Target <QuranTarget bare /></label>}>
      <Group><PageCounter /></Group>
    </Section>
  );
}
