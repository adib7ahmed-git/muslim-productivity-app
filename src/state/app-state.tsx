"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Splash } from "@/components/brand/splash";
import { Button } from "@/components/ui";
import { toKey, type DateKey } from "@/lib/dates";
import { EMPTY_DAY, ramadanDay, type DayLog, type RamadanSettings } from "@/lib/progress";
import type { Aim, AppData, Dhikr, Goal, Habit } from "@/lib/types";
import { AccountProvider, useAccount } from "./account";
import { createRemote } from "./remote";
import { combine } from "./rows";
import { PREVIEW_RAMADAN_DAY, sampleData } from "./sample-data";
import { emptyData, erase, load, onOtherTab, save } from "./storage";
import { Sync, type SyncStatus } from "./sync";

/**
 * Without an account, data is kept in this browser. Signed in, it is kept in the account
 * with a copy here, so the app opens at once and works through a lost connection.
 *
 * "own" is the person's real data and is saved. The sample modes let someone look
 * around first; they live in memory and never touch the saved data.
 */
export type Mode = "own" | "sample" | "sample-ramadan";
type State = { mode: Mode; today: DateKey; selected: DateKey; data: AppData; /** False until an account has been fetched once. */ ready: boolean };

const start = (mode: Mode, userId: string | null, known?: AppData): State => {
  const today = mode === "sample-ramadan" ? PREVIEW_RAMADAN_DAY : toKey(new Date());
  const own = mode === "own" ? known ?? load(userId)?.data : undefined;
  const data = mode === "own" ? own ?? emptyData(today) : sampleData(today, mode === "sample-ramadan");
  return { mode, today, selected: today, data, ready: mode !== "own" || !userId || Boolean(own) };
};

/** randomUUID needs a secure page, which a phone on the home network does not have. */
const newId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const browserHasEntries = () => Boolean(load(null)?.data.onboarded);

function useAppStateValue() {
  const { client, user } = useAccount();
  const userId = user?.id ?? null;
  // Read once: syncing tells changes apart by identity, so both must hold the same object.
  const [saved] = useState(() => load(userId));
  const [state, setState] = useState(() => start("own", userId, saved?.data));
  const [saveFailed, setSaveFailed] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("saved");
  /** Entries made here before signing in to an account that already had its own. */
  const [unclaimed, setUnclaimed] = useState(false);
  const { data, mode } = state;

  const [sync] = useState(() => {
    if (!client || !userId) return null;
    const engine: Sync = new Sync(createRemote(client, userId), {
      receive(received) {
        let next = received;
        const before = load(null)?.data;
        if (before?.onboarded && !received.onboarded) {
          // A new account starts with what this browser already holds.
          next = before;
          engine.change(next);
          void engine.flush().then((sent) => { if (sent) erase(null); });
        } else {
          setUnclaimed(Boolean(before?.onboarded));
        }
        setState((s) => (s.mode === "own" ? { ...s, data: next, ready: true } : s));
      },
      // Not a warning when this fails: the account has the data.
      remember: (mine, synced) => void save(userId, mine, synced),
      status: setSyncStatus,
    }, state.data, saved?.synced ?? null);
    return engine;
  });

  useEffect(() => {
    if (!sync) return;
    sync.start();
    const again = () => { if (document.visibilityState === "visible") void sync.refresh(); };
    // Leaving the page is the last chance to send; anything unsent goes next time.
    const leave = () => { if (document.visibilityState === "hidden") void sync.flush(); };
    addEventListener("online", again);
    document.addEventListener("visibilitychange", again);
    document.addEventListener("visibilitychange", leave);
    return () => {
      sync.stop();
      removeEventListener("online", again);
      document.removeEventListener("visibilitychange", again);
      document.removeEventListener("visibilitychange", leave);
    };
  }, [sync]);

  useEffect(() => {
    if (mode !== "own" || !data.onboarded) return;
    if (sync) return sync.change(data);
    const ok = save(null, data, null);
    // Deferred so that a failed save never blocks the change on screen.
    const timer = setTimeout(() => setSaveFailed(!ok));
    return () => clearTimeout(timer);
  }, [data, mode, sync]);

  useEffect(() => onOtherTab(userId, (saved) => {
    if (sync && !saved) return; // Signed out elsewhere; the account provider handles it.
    if (sync && saved) sync.adopt(saved.data, saved.synced);
    setState((s) => (s.mode === "own" ? { ...s, data: saved?.data ?? emptyData(s.today) } : s));
  }), [sync, userId]);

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
      ready: state.ready,
      saveFailed,
      syncStatus,
      retry: () => void sync?.refresh(),
      unclaimed,
      /** Adds the browser's earlier entries to the account, or leaves them where they are. */
      async claim(add: boolean) {
        setUnclaimed(false);
        const before = load(null)?.data;
        if (!add || !sync || !before) return;
        const next = combine(sync.data, before);
        setState((s) => (s.mode === "own" ? { ...s, data: next } : s));
        sync.change(next);
        if (await sync.flush()) erase(null);
        else setUnclaimed(browserHasEntries());
      },
      today: state.today,
      selected: state.selected,
      select: (selected: DateKey) => setState((s) => ({ ...s, selected })),
      setMode: (next: Mode) => setState(start(next, userId, sync?.data)),
      /** Resolves to false when the account could not be reached and nothing was erased. */
      async eraseAll() {
        if (sync && !(await sync.erase())) return false;
        erase(userId);
        setState(start("own", userId, emptyData(toKey(new Date()))));
        return true;
      },
      /** Resolves to false when unsent changes would be lost. */
      async signOut() {
        if (!client || !sync || !(await sync.flush())) return false;
        const { error } = await client.auth.signOut({ scope: "local" });
        if (!error) erase(userId);
        return !error;
      },
      async deleteAccount() {
        if (!client) return false;
        const { error } = await client.rpc("delete_my_account");
        if (error) return false;
        sync?.stop();
        erase(userId);
        await client.auth.signOut({ scope: "local" });
        return true;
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
      updateGoal: (id: string, change: Partial<Goal>) =>
        edit((d) => ({ goals: patch(d.goals, id, change.done === undefined ? change : { ...change, doneAt: change.done ? new Date().toISOString() : undefined }) })),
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
      // Days that have passed keep the target they had.
      setQuranTarget: (quranTarget: number) =>
        edit((d, s) => ({
          quranTarget,
          logs: Object.fromEntries(Object.entries(d.logs).map(([date, log]) => [date, date < s.today && !log.quranTarget ? { ...log, quranTarget: d.quranTarget } : log])),
        })),
    };
  }, [data, mode, saveFailed, syncStatus, unclaimed, client, sync, userId, state.ready, state.today, state.selected]);
}

const Context = createContext<ReturnType<typeof useAppStateValue> | null>(null);

const noSubscription = () => () => {};

/** Waits for the browser, because "today" depends on the user's time zone. */
export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  return inBrowser ? <AccountProvider><ForPerson>{children}</ForPerson></AccountProvider> : <Splash />;
}

/** Starts afresh for each person, so nobody ever sees the previous one's data. */
function ForPerson({ children }: { children: React.ReactNode }) {
  const { user } = useAccount();
  return <Provider key={user?.id ?? "browser"}>{children}</Provider>;
}

function Provider({ children }: { children: React.ReactNode }) {
  const value = useAppStateValue();
  if (!value.ready) return value.syncStatus === "waiting" ? <Unreachable retry={value.retry} /> : <Splash />;
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Only on a device that has never opened this account before. */
function Unreachable({ retry }: { retry: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">We could not reach your account</h1>
      <p className="max-w-[36ch] text-muted">Your entries are safe. Check your connection and try again.</p>
      <Button onClick={retry} className="mt-3">Try again</Button>
    </main>
  );
}

export function useAppState() {
  const value = useContext(Context);
  if (!value) throw new Error("useAppState must be used inside AppStateProvider");
  return value;
}
