"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { WORSHIP } from "@/components/shell/nav";
import { pageWord } from "@/components/quran/quran-section";
import { Group, PageHeader } from "@/components/ui";
import { daysBetween } from "@/lib/dates";
import { PRAYERS } from "@/lib/progress";
import { dhikrOn, quranTargetOn } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

/** Every kind of worship in one list, with where each stands today. The way in on a phone. */
export function WorshipScreen() {
  const { data, today, logFor, ramadan, ramadanDayOf } = useAppState();
  const log = logFor(today), dhikr = dhikrOn(data, today), target = quranTargetOn(data, today);
  const until = daysBetween(today, ramadan.start), day = ramadanDayOf(today);
  const now: Record<string, string> = {
    "/prayer": log.exempt ? "Exempt today" : `${PRAYERS.filter((p) => log.prayers[p]).length} of ${PRAYERS.length} prayed`,
    "/quran": `${log.pages} of ${target} ${pageWord(target)}`,
    "/dhikr": dhikr.length ? `${dhikr.filter((d) => (log.dhikr?.[d.id] ?? 0) >= d.target).length} of ${dhikr.length} complete` : "",
    "/fasting": !log.exempt && log.fast === "kept" ? "Fasted today" : "",
    "/ramadan": day ? `Day ${day}` : until > 0 ? `In ${until} ${until === 1 ? "day" : "days"}` : "",
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Worship" />
      <Group className="mt-6 divide-y divide-line overflow-hidden">
        {WORSHIP.map(({ href, label, icon: Icon }) => (
          <Link
            key={href} href={href} aria-labelledby={`to${href.replace("/", "-")}`} aria-describedby={`now${href.replace("/", "-")}`}
            className="flex min-h-18 items-center gap-4 px-5 transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2 active:bg-fill"
          >
            <Icon size={22} strokeWidth={1.75} aria-hidden className="shrink-0 text-accent" />
            <span id={`to${href.replace("/", "-")}`} className="flex-1 text-heading">{label}</span>
            <span id={`now${href.replace("/", "-")}`} className="text-support text-muted">{now[href]}</span>
            <ChevronRight size={18} aria-hidden className="-mr-1 shrink-0 text-muted" />
          </Link>
        ))}
      </Group>
    </div>
  );
}
