"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { toKey, type DateKey } from "@/lib/dates";
import { EMPTY_DAY, ramadanDay, type DayLog, type RamadanSettings } from "@/lib/progress";
import { PREVIEW_RAMADAN_DAY, RAMADAN, sampleGoals, sampleLogs, type Goal } from "./sample-data";

/**
 * Phase 1 keeps sample data in memory, so a reload resets it.
 * Phase 3 replaces this provider with Supabase; components keep the same hook.
 */
type Data = {
  today: DateKey;
  selected: DateKey;
  logs: Record<DateKey, DayLog>;
  goals: Goal[];
  ramadan: RamadanSettings;
  quranTarget: number;
};

function initial(duringRamadan: boolean): Data {
  const today = duringRamadan ? PREVIEW_RAMADAN_DAY : toKey(new Date());
  return {
    today,
    selected: today,
    logs: sampleLogs(today, duringRamadan),
    goals: sampleGoals(today),
    ramadan: RAMADAN,
    quranTarget: duringRamadan ? 20 : 4,
  };
}

function useAppStateValue() {
  const [duringRamadan, setMode] = useState(false);
  const [data, setData] = useState(() => initial(false));
  const patch = (change: Partial<Data>) => setData((d) => ({ ...d, ...change }));

  return useMemo(
    () => ({
      ...data,
      duringRamadan,
      showRamadan(on: boolean) {
        setMode(on);
        setData(initial(on));
      },
      select: (selected: DateKey) => patch({ selected }),
      logFor: (date: DateKey) => data.logs[date] ?? EMPTY_DAY,
      ramadanDayOf: (date: DateKey) => ramadanDay(date, data.ramadan),
      updateLog: (date: DateKey, change: Partial<DayLog>) =>
        setData((d) => ({ ...d, logs: { ...d.logs, [date]: { ...(d.logs[date] ?? EMPTY_DAY), ...change } } })),
      addGoal: (goal: Omit<Goal, "id" | "done">) =>
        setData((d) => ({ ...d, goals: [...d.goals, { ...goal, id: crypto.randomUUID(), done: false }] })),
      updateGoal: (id: string, change: Partial<Goal>) =>
        setData((d) => ({ ...d, goals: d.goals.map((g) => (g.id === id ? { ...g, ...change } : g)) })),
      setGoals: (goals: Goal[]) => patch({ goals }),
      setRamadan: (ramadan: RamadanSettings) => patch({ ramadan }),
      setQuranTarget: (quranTarget: number) => patch({ quranTarget }),
    }),
    [data, duringRamadan],
  );
}

const Context = createContext<ReturnType<typeof useAppStateValue> | null>(null);

const noSubscription = () => () => {};

/** Waits for the browser, because "today" depends on the user's time zone. */
export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  return inBrowser ? <Provider>{children}</Provider> : null;
}

function Provider({ children }: { children: React.ReactNode }) {
  return <Context.Provider value={useAppStateValue()}>{children}</Context.Provider>;
}

export function useAppState() {
  const value = useContext(Context);
  if (!value) throw new Error("useAppState must be used inside AppStateProvider");
  return value;
}
