"use client";

import { Card, Segmented } from "@/components/ui";
import type { DateKey } from "@/lib/dates";
import { useAppState } from "@/state/app-state";

/** Fast and Taraweeh for one day. Used on Today and on the Ramadan screen. */
export function FastCard({ date, title = "Ramadan" }: { date: DateKey; title?: string }) {
  const { today, logFor, updateLog, ramadanDayOf } = useAppState();
  const log = logFor(date);
  const future = date > today;

  return (
    <Card aria-labelledby="fast-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="fast-title" className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted">Day {ramadanDayOf(date)}</p>
      </div>
      {future ? (
        <p className="mt-3 text-muted">You can record this day once it arrives.</p>
      ) : (
        <div className="mt-4 grid gap-4">
          <div className="grid gap-2">
            <p className="text-sm text-muted">Fast</p>
            <Segmented
              label="Fast" value={log.exempt ? "exempt" : log.fast}
              options={[{ value: "kept", label: "Fasted" }, { value: "missed", label: "Missed" }, { value: "exempt", label: "Exempt" }]}
              onChange={(v) => updateLog(date, v === "exempt" ? { exempt: true, fast: undefined } : { exempt: false, fast: v })}
            />
          </div>
          <div className="grid gap-2">
            <p className="text-sm text-muted">Taraweeh</p>
            <Segmented
              label="Taraweeh" value={log.taraweeh === undefined ? undefined : log.taraweeh ? "yes" : "no"}
              options={[{ value: "yes", label: "Prayed" }, { value: "no", label: "Not tonight" }]}
              onChange={(v) => updateLog(date, { taraweeh: v === "yes" })}
            />
          </div>
        </div>
      )}
    </Card>
  );
}
