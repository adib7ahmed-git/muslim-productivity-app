"use client";

import { Minus, Plus } from "lucide-react";
import { Card, IconButton, ProgressBar } from "@/components/ui";
import { useAppState } from "@/state/app-state";

export function QuranCard() {
  const { selected, logFor, updateLog, quranTarget, setQuranTarget } = useAppState();
  const { pages } = logFor(selected);
  const set = (n: number) => updateLog(selected, { pages: Math.min(Math.max(n, 0), 604) });

  return (
    <Card aria-labelledby="quran-title">
      <h2 id="quran-title" className="text-lg font-semibold tracking-tight">Quran</h2>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p><span className="text-4xl font-semibold tracking-tight">{pages}</span> <span className="text-muted">{pages === 1 ? "page" : "pages"}</span></p>
        <div className="flex gap-2">
          <IconButton aria-label="One page fewer" className="border border-line" disabled={pages === 0} onClick={() => set(pages - 1)}><Minus size={18} aria-hidden /></IconButton>
          <IconButton aria-label="One page more" className="border border-line" onClick={() => set(pages + 1)}><Plus size={18} aria-hidden /></IconButton>
        </div>
      </div>
      <div className="mt-4"><ProgressBar value={pages} max={quranTarget} label="Quran pages read" /></div>
      <label className="mt-2 flex items-center justify-between gap-2 text-sm text-muted">
        Daily target
        <select
          value={quranTarget} onChange={(e) => setQuranTarget(Number(e.target.value))}
          className="min-h-11 rounded-lg bg-transparent text-right text-base text-ink sm:text-sm"
        >
          {[...new Set([1, 2, 4, 5, 10, 15, 20, 21, 25, 40, quranTarget])].sort((a, b) => a - b).map((n) => (
            <option key={n} value={n} className="bg-surface">{n} {n === 1 ? "page" : "pages"}</option>
          ))}
        </select>
      </label>
    </Card>
  );
}
