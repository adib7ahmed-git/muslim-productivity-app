"use client";

import { Segmented } from "@/components/ui";
import type { DateKey } from "@/lib/dates";
import { useAppState } from "@/state/app-state";

/** Fast and Taraweeh for one day of Ramadan. Used on Today, on the calendar and on the Ramadan screen. */
export function FastControls({ date }: { date: DateKey }) {
  const { today, logFor, updateLog } = useAppState();
  const log = logFor(date);
  if (date > today) return <p className="text-muted">You can record this day once it arrives.</p>;

  return (
    <div className="grid gap-2.5">
      <Segmented
        label="Fast" value={log.exempt ? "exempt" : log.fast}
        options={[{ value: "kept", label: "Fasted" }, { value: "missed", label: "Missed" }, { value: "exempt", label: "Exempt" }]}
        onChange={(v) => updateLog(date, v === "exempt" ? { exempt: true, fast: undefined } : { exempt: false, fast: v })}
      />
      <Segmented
        label="Taraweeh" value={log.taraweeh === undefined ? undefined : log.taraweeh ? "yes" : "no"}
        options={[{ value: "yes", label: "Prayed Taraweeh" }, { value: "no", label: "Not tonight" }]}
        onChange={(v) => updateLog(date, { taraweeh: v === "yes" })}
      />
    </div>
  );
}
