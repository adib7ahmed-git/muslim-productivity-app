"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cx, Group, IconButton, inset, ProgressBar, Section, Select } from "@/components/ui";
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

/** Pages read on the selected day: typed, or counted one at a time. */
export function PageCounter() {
  const { data, selected, logFor, updateLog } = useAppState();
  const { pages } = logFor(selected);
  // A past day keeps the target it had.
  const target = quranTargetOn(data, selected);
  /** What is in the box while it is being typed in, such as nothing at all. */
  const [typed, setTyped] = useState<string | null>(null);
  const within = (n: number) => Math.min(Math.max(Math.round(n) || 0, 0), MUSHAF_PAGES);
  const change = (by: number) => { setTyped(null); updateLog(selected, (log) => ({ pages: within(log.pages + by) })); };

  return (
    <div className={cx(inset, "py-4")}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-baseline">
          <input
            id="pages" aria-label="Pages read" type="text" inputMode="numeric" maxLength={3} value={typed ?? pages} enterKeyHint="done" autoComplete="off"
            onChange={(e) => { const text = e.target.value.replace(/\D/g, ""); setTyped(text); updateLog(selected, { pages: within(Number(text)) }); }}
            onFocus={(e) => e.target.select()} onBlur={() => setTyped(null)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            style={{ width: `calc(${Math.max(String(typed ?? pages).length, 1)}ch + 1rem)` }}
            className="-my-1 -ml-2 min-h-11 min-w-11 rounded-cell bg-transparent px-2 text-title tabular-nums transition-colors hover:bg-fill focus:bg-fill"
          />
          <span className="text-muted">of {target} {pageWord(target)}</span>
        </p>
        <div className="flex gap-2">
          <IconButton aria-label="One page fewer" tone="quiet" disabled={pages === 0} onClick={() => change(-1)}><Minus size={18} aria-hidden /></IconButton>
          <IconButton aria-label="One page more" tone="solid" onClick={() => change(1)}><Plus size={18} aria-hidden /></IconButton>
        </div>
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
