"use client";

import { opening } from "@/lib/briefing";
import type { Next } from "@/lib/prayer-times";
import { useAppState } from "@/state/app-state";

/** The briefing itself: the day in a few sentences, written from what is recorded. */
export function Opening({ next, timeZone }: { next: Next | null; timeZone?: string }) {
  const { data, today } = useAppState();
  return (
    <p id="briefing" className="mt-5 max-w-[46ch] text-pretty text-[clamp(1.15rem,1.05rem+0.55vw,1.45rem)] leading-[1.45] tracking-[-0.012em] text-muted sm:mt-6">
      {opening(data, today, next, timeZone).map((sentence, i) => (
        <span key={i}>{i > 0 && " "}{sentence.map((w, j) => (w.strong ? <strong key={j} className="break-words font-medium text-ink">{w.text}</strong> : w.text))}</span>
      ))}
    </p>
  );
}
