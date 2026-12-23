"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { IconButton, ProgressBar, Section } from "@/components/ui";
import { MUSHAF_PAGES } from "@/lib/progress";
import { quranTargetOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

const TARGETS = [1, 2, 4, 5, 10, 15, 20, 21, 25, 40];
const pageWord = (n: number) => (n === 1 ? "page" : "pages");

export function QuranTarget({ className }: { className?: string }) {
  const { quranTarget, setQuranTarget } = useAppState();
  return (
    <select aria-label="Daily Quran target" value={quranTarget} onChange={(e) => setQuranTarget(Number(e.target.value))} className={className}>
      {[...new Set([...TARGETS, quranTarget])].sort((a, b) => a - b).map((n) => (
        <option key={n} value={n} className="bg-surface text-ink">{n} {pageWord(n)}</option>
      ))}
    </select>
  );
}

export function QuranSection() {
  const { data, selected, today, logFor, updateLog } = useAppState();
  const { pages } = logFor(selected);
  // A past day keeps the target it had.
  const target = quranTargetOn(data, selected);
  /** What is in the box while it is being typed in, such as nothing at all. */
  const [typed, setTyped] = useState<string | null>(null);
  const within = (n: number) => Math.min(Math.max(Math.round(n) || 0, 0), MUSHAF_PAGES);
  const change = (by: number) => { setTyped(null); updateLog(selected, (log) => ({ pages: within(log.pages + by) })); };

  return (
    <Section
      id="quran" title="Quran"
      aside={selected === today && <label className="flex items-center gap-1.5">Target <QuranTarget className="-my-2 min-h-11 rounded-lg bg-transparent text-base font-medium text-ink sm:text-sm" /></label>}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-baseline">
          <input
            id="pages" aria-label="Pages read" type="text" inputMode="numeric" maxLength={3} value={typed ?? pages}
            onChange={(e) => { const text = e.target.value.replace(/\D/g, ""); setTyped(text); updateLog(selected, { pages: within(Number(text)) }); }}
            onFocus={(e) => e.target.select()} onBlur={() => setTyped(null)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            style={{ width: `calc(${Math.max(String(typed ?? pages).length, 1)}ch + 1rem)` }}
            className="-ml-1.5 rounded-lg bg-transparent px-1.5 text-[2.5rem] font-semibold leading-tight tracking-[-0.04em] transition-colors hover:bg-sunken focus:bg-sunken"
          />
          <span className="text-muted">of {target} {pageWord(target)}</span>
        </p>
        <div className="flex gap-2">
          <IconButton aria-label="One page fewer" className="bg-sunken" disabled={pages === 0} onClick={() => change(-1)}><Minus size={18} aria-hidden /></IconButton>
          <IconButton aria-label="One page more" className="bg-accent text-on-accent hover:bg-accent hover:text-on-accent hover:opacity-90" onClick={() => change(1)}><Plus size={18} aria-hidden /></IconButton>
        </div>
      </div>
      <div className="mt-4"><ProgressBar value={pages} max={target} label="Quran pages read" /></div>
    </Section>
  );
}
