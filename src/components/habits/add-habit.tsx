"use client";

import { useState } from "react";
import { AddRow } from "@/components/ui";
import type { Habit } from "@/lib/types";
import { useAppState } from "@/state/app-state";

const WEEK = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]] as const;

/** Chosen weekdays. None chosen means every day. */
export function DayPicker({ id, days, onChange }: { id: string; days: number[]; onChange: (days: number[]) => void }) {
  return (
    <div>
      <p id={`days-${id}`} className="mb-1.5 text-support text-muted">Every day, or only on the days you choose</p>
      <div role="group" aria-labelledby={`days-${id}`} className="grid grid-cols-7 gap-1">
        {WEEK.map(([n, label]) => (
          <button
            key={n} type="button" aria-pressed={days.includes(n)}
            onClick={() => onChange(days.includes(n) ? days.filter((d) => d !== n) : [...days, n])}
            className="min-h-control rounded-control bg-fill text-meta text-muted transition-colors hover:text-ink aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-on-accent"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** What is saved: nothing when every day is meant. */
export const chosenDays = (days: number[]) => (days.length > 0 && days.length < 7 ? [...days].sort() : undefined);

export function AddHabit({ kind, placeholder }: { kind: Habit["kind"]; placeholder: string }) {
  const { addHabit } = useAppState();
  const [title, setTitle] = useState("");
  const [days, setDays] = useState<number[]>([]);

  function submit() {
    addHabit({ title: title.trim(), kind, days: chosenDays(days) });
    setTitle("");
    setDays([]);
  }

  return (
    <AddRow id={`habit-${kind}`} placeholder={placeholder} maxLength={80} value={title} onChange={setTitle} onSubmit={submit}>
      <DayPicker id={kind} days={days} onChange={setDays} />
    </AddRow>
  );
}
