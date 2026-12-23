"use client";

import { Check } from "lucide-react";
import { Card } from "@/components/ui";
import { PRAYERS } from "@/lib/progress";
import { useAppState } from "@/state/app-state";

export function SalahCard() {
  const { selected, logFor, updateLog } = useAppState();
  const log = logFor(selected);
  const done = PRAYERS.filter((p) => log.prayers[p]).length;

  return (
    <Card aria-labelledby="salah-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="salah-title" className="text-lg font-semibold tracking-tight">Salah</h2>
        <p className="text-sm text-muted">{log.exempt ? "Exempt" : `${done} of ${PRAYERS.length} prayed`}</p>
      </div>
      <div className="relative mt-5 grid grid-cols-5">
        {/* The line ties the prayers together as one day. */}
        <div aria-hidden className="absolute inset-x-[10%] top-6 h-px bg-line sm:top-8" />
        {PRAYERS.map((prayer) => {
          const on = Boolean(log.prayers[prayer]);
          return (
            <button
              key={prayer} type="button" aria-pressed={on} disabled={log.exempt}
              onClick={() => updateLog(selected, { prayers: { ...log.prayers, [prayer]: !on } })}
              className="group relative grid justify-items-center gap-2.5 rounded-xl text-sm text-muted aria-pressed:text-ink disabled:opacity-40 sm:text-[15px]"
            >
              <span className="grid size-12 place-items-center rounded-full border border-line bg-surface text-transparent transition-all duration-200 group-hover:border-accent group-active:scale-95 group-aria-pressed:border-accent group-aria-pressed:bg-accent group-aria-pressed:text-on-accent sm:size-16">
                <Check className="size-5 sm:size-6" strokeWidth={2.25} aria-hidden />
              </span>
              {prayer}
            </button>
          );
        })}
      </div>
      <label className="mt-4 flex min-h-11 w-fit items-center gap-2.5 text-sm text-muted">
        <input
          type="checkbox" className="size-4 accent-(--accent)" checked={Boolean(log.exempt)}
          onChange={(e) => updateLog(selected, { exempt: e.target.checked })}
        />
        Exempt this day
      </label>
    </Card>
  );
}
