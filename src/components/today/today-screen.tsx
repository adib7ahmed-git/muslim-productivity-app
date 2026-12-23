"use client";

import Link from "next/link";
import { Ring } from "@/components/ui";
import { GoalsCard } from "@/components/goals/goals-card";
import { QuranCard } from "@/components/quran/quran-card";
import { FastCard } from "@/components/ramadan/fast-card";
import { SalahCard } from "@/components/salah/salah-card";
import { daysBetween, formatDate, hijriDate } from "@/lib/dates";
import { dayProgress } from "@/lib/progress";
import { useAppState } from "@/state/app-state";
import { DayStrip } from "./day-strip";

export function TodayScreen() {
  const { today, selected, logFor, quranTarget, ramadan, ramadanDayOf } = useAppState();
  const inRamadan = ramadanDayOf(selected) !== null;
  const progress = dayProgress(logFor(selected), quranTarget, inRamadan);
  const untilRamadan = daysBetween(today, ramadan.start);

  return (
    <div className="grid gap-4 sm:gap-5">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[clamp(1.7rem,5vw,2.5rem)] font-semibold leading-tight tracking-tight">
            {formatDate(selected, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}
          </h1>
          <p className="mt-1 text-muted">{hijriDate(selected)}</p>
          {untilRamadan > 0 && (
            <p className="mt-1 text-muted">
              <Link href="/ramadan" className="underline decoration-line underline-offset-4 hover:text-ink">
                Ramadan is expected in {untilRamadan} {untilRamadan === 1 ? "day" : "days"}
              </Link>
            </p>
          )}
        </div>
        <div role="status" aria-label={`${progress.done} of ${progress.total} worship habits complete`}>
          <Ring percent={progress.percent} size={104} stroke={8}>
            <span className="grid justify-items-center">
              <span className="text-2xl font-semibold tracking-tight">{progress.percent}%</span>
              <span className="text-[13px] text-muted">{progress.done} of {progress.total}</span>
            </span>
          </Ring>
        </div>
      </header>

      <DayStrip />
      <SalahCard />
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <GoalsCard key={selected} />
        <div className="grid content-start gap-4 sm:gap-5 max-lg:order-first">
          {inRamadan && <FastCard date={selected} />}
          <QuranCard />
        </div>
      </div>
    </div>
  );
}
