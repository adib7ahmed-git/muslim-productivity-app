"use client";

import { Minus, Plus } from "lucide-react";
import { IconButton, ProgressBar, Section } from "@/components/ui";
import { MUSHAF_PAGES } from "@/lib/progress";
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
  const { selected, logFor, updateLog, quranTarget } = useAppState();
  const { pages } = logFor(selected);
  const change = (by: number) => updateLog(selected, (log) => ({ pages: Math.min(Math.max(log.pages + by, 0), MUSHAF_PAGES) }));

  return (
    <Section
      id="quran" title="Quran"
      aside={<label className="flex items-center gap-1.5">Target <QuranTarget className="-my-2 min-h-11 rounded-lg bg-transparent text-base font-medium text-ink sm:text-sm" /></label>}
    >
      <div className="flex items-center justify-between gap-3">
        <p><span className="text-[2.5rem] font-semibold leading-none tracking-[-0.04em]">{pages}</span> <span className="ml-1 text-muted">of {quranTarget} {pageWord(quranTarget)}</span></p>
        <div className="flex gap-2">
          <IconButton aria-label="One page fewer" className="bg-sunken" disabled={pages === 0} onClick={() => change(-1)}><Minus size={18} aria-hidden /></IconButton>
          <IconButton aria-label="One page more" className="bg-accent text-on-accent hover:bg-accent hover:text-on-accent hover:opacity-90" onClick={() => change(1)}><Plus size={18} aria-hidden /></IconButton>
        </div>
      </div>
      <div className="mt-4"><ProgressBar value={pages} max={quranTarget} label="Quran pages read" /></div>
    </Section>
  );
}
