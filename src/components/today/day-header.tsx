"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cx, PageHeader, textAction } from "@/components/ui";
import { longDate } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { WeekStrip } from "./week-strip";

/** The name of a page about one day. Pressing the date shows the past week, any day of which can be corrected. */
export function DayHeader({ title, also, aside }: { title: string; /** After the date. */ also?: string; aside?: ReactNode }) {
  const { today, selected, select } = useAppState();
  const [choosing, setChoosing] = useState(false);
  const open = choosing || selected !== today;
  return (
    <>
      <div className="flex items-start justify-between gap-4 *:first:min-w-0">
        <PageHeader title={title}>
          <button
            type="button" aria-expanded={open} aria-controls="days"
            onClick={() => { if (open) select(today); setChoosing(!open); }}
            className="-my-2 flex min-h-11 items-center gap-1.5 rounded-cell text-left transition-colors hover:text-ink"
          >
            <span>{longDate(selected)}{also && `, ${also}`}</span>
            <ChevronDown size={16} aria-hidden className={cx("shrink-0 transition-transform", open && "rotate-180")} />
          </button>
        </PageHeader>
        {aside}
      </div>
      <div id="days">
        {open && (
          <div className="mt-4 animate-enter">
            <WeekStrip />
            {selected !== today && <button type="button" onClick={() => { select(today); setChoosing(false); }} className={cx(textAction, "mt-1")}>Back to today</button>}
          </div>
        )}
      </div>
    </>
  );
}
