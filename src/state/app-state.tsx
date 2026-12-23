"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Splash } from "@/components/brand/splash";
import { toKey, type DateKey } from "@/lib/dates";
import { EMPTY_DAY, ramadanDay, type DayLog, type RamadanSettings } from "@/lib/progress";
import type { Aim, AppData, Dhikr, Goal, Habit } from "@/lib/types";
import { PREVIEW_RAMADAN_DAY, sampleData } from "./sample-data";
import { emptyData, erase, load, onOtherTab, save } from "./storage";

/**
 * Data is kept in this browser until accounts exist. Phase 3 replaces the inside of
 * this provider with Supabase; components keep the same hook.
 *
 * "own" is the person's real data and is saved. The sample modes let someone look
 * around first; they live in memory and never touch the saved data.
 */
export type Mode = "own" | "sample" | "sample-ramadan";
type State = { mode: Mode; today: DateKey; selected: DateKey; data: AppData };

const start = (mode: Mode): State => {
  const today = mode === "sample-ramadan" ? PREVIEW_RAMADAN_DAY : toKey(new Date());
  const data = mode === "own" ? load() ?? emptyData(today) : sampleData(today, mode === "sample-ramadan");
  return { mode, today, selected: today, data };
};

/** randomUUID needs a secure page, which a phone on the home network does not have. */
const newId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function useAppStateValue() {
  const [state, setState] = useState(() => start("own"));
  const [saveFailed, setSaveFailed] = useState(false);
  const { data, mode } = state;

  useEffect(() => {
    if (mode !== "own" || !data.onboarded) return;
    const ok = save(data);
    // Deferred so that a failed save never blocks the change on screen.
    const timer = setTimeout(() => setSaveFailed(!ok));
    return () => clearTimeout(timer);
  }, [data, mode]);

  useEffect(() => onOtherTab((saved) => setState((s) => (s.mode === "own" ? { ...s, data: saved ?? emptyData(s.today) } : s))), []);

  // Moves to the new day when the app is left open past midnight.
  useEffect(() => {
    const check = () => setState((s) => {
      const today = toKey(new Date());
      if (s.mode === "sample-ramadan" || s.today === today) return s;
      return { ...s, today, selected: s.selected === s.today ? today : s.selected };
    });
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return useMemo(() => {
    const edit = (change: (d: AppData, s: State) => Partial<AppData>) =>
      setState((s) => ({ ...s, data: { ...s.data, ...change(s.data, s) } }));
    const patch = <T extends { id: string }>(list: T[], id: string, change: Partial<T>) =>
      list.map((item) => (item.id === id ? { ...item, ...change } : item));

    return {
      ...data,
      data,
      mode,
      saveFailed,
      today: state.today,
      selected: state.selected,
      select: (selected: DateKey) => setState((s) => ({ ...s, selected })),
      setMode: (next: Mode) => setState(start(next)),
      eraseAll() {
        erase();
        setState(start("own"));
      },
      update: (change: Partial<AppData>) => edit(() => change),

      logFor: (date: DateKey) => data.logs[date] ?? EMPTY_DAY,
      ramadanDayOf: (date: DateKey) => ramadanDay(date, data.ramadan),
      updateLog: (date: DateKey, change: Partial<DayLog> | ((log: DayLog) => Partial<DayLog>)) =>
        edit((d) => {
          const log = d.logs[date] ?? EMPTY_DAY;
          return { logs: { ...d.logs, [date]: { ...log, ...(typeof change === "function" ? change(log) : change) } } };
        }),

      addGoal: (goal: Omit<Goal, "id" | "done">) => edit((d) => ({ goals: [...d.goals, { ...goal, id: newId(), done: false }] })),
      updateGoal: (id: string, change: Partial<Goal>) => edit((d) => ({ goals: patch(d.goals, id, change) })),
      setGoals: (goals: Goal[]) => edit(() => ({ goals })),

      addAim: (aim: Omit<Aim, "id" | "current">) => edit((d) => ({ aims: [...d.aims, { ...aim, id: newId(), current: 0 }] })),
      updateAim: (id: string, change: Partial<Aim>) => edit((d) => ({ aims: patch(d.aims, id, change) })),
      setAims: (aims: Aim[]) => edit(() => ({ aims })),

      // Adding back a suggested practice starts it again from today.
      addHabit: (habit: Omit<Habit, "id" | "since"> & { id?: string }) =>
        edit((d, s) => ({ habits: [...d.habits.filter((h) => h.id !== habit.id), { ...habit, id: habit.id ?? newId(), since: s.today }] })),
      updateHabit: (id: string, change: Partial<Habit>) => edit((d) => ({ habits: patch(d.habits, id, change) })),
      addDhikr: (dhikr: Omit<Dhikr, "id" | "since"> & { id?: string }) =>
        edit((d, s) => ({ dhikr: [...d.dhikr.filter((x) => x.id !== dhikr.id), { ...dhikr, id: dhikr.id ?? newId(), since: s.today }] })),
      updateDhikr: (id: string, change: Partial<Dhikr>) => edit((d) => ({ dhikr: patch(d.dhikr, id, change) })),

      setRamadan: (ramadan: RamadanSettings) => edit(() => ({ ramadan })),
      setQuranTarget: (quranTarget: number) => edit(() => ({ quranTarget })),
    };
  }, [data, mode, saveFailed, state.today, state.selected]);
}

const Context = createContext<ReturnType<typeof useAppStateValue> | null>(null);

const noSubscription = () => () => {};

/** Waits for the browser, because "today" depends on the user's time zone. */
export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  return inBrowser ? <Provider>{children}</Provider> : <Splash />;
}

function Provider({ children }: { children: React.ReactNode }) {
  return <Context.Provider value={useAppStateValue()}>{children}</Context.Provider>;
}

export function useAppState() {
  const value = useContext(Context);
  if (!value) throw new Error("useAppState must be used inside AppStateProvider");
  return value;
}
