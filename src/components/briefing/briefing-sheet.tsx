"use client";

import Link from "next/link";
import { Sheet, textAction } from "@/components/ui";
import { opening } from "@/lib/briefing";
import { daysBetween } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { Insights } from "./insights";
import { DailyReflection } from "./reflection";

/** The day in words, what the week says, and one line to think about. Opened when it is wanted. */
export function BriefingSheet({ onClose }: { onClose: () => void }) {
  const { data, today, ramadan } = useAppState();
  const until = daysBetween(today, ramadan.start);
  return (
    <Sheet title="Daily briefing" onClose={onClose}>
      <p id="briefing" className="mb-section text-pretty text-lead font-normal text-muted">
        {opening(data, today).map((sentence, i) => (
          <span key={i}>{i > 0 && " "}{sentence.map((w, j) => (w.strong ? <strong key={j} className="break-words font-medium text-ink">{w.text}</strong> : w.text))}</span>
        ))}
      </p>
      <Insights />
      <DailyReflection date={today} />
      {until > 0 && <p className="mt-6 text-support"><Link href="/ramadan" className={textAction}>Ramadan is expected in {until} {until === 1 ? "day" : "days"}</Link></p>}
    </Sheet>
  );
}
