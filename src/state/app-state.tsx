"use client";

import { createContext, useContext, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Splash } from "@/components/brand/splash";
import { ShellSkeleton } from "@/components/shell/shell-skeleton";
import { Button, Message } from "@/components/ui";
import { addDays, toKey, type DateKey } from "@/lib/dates";
import { EMPTY_DAY, ramadanDay, rollRamadan, type DayLog, type RamadanSettings } from "@/lib/progress";
import { startPractice, trackedFrom } from "@/lib/tracking";
import type { Aim, AppData, Dhikr, Goal, Habit } from "@/lib/types";
import { AccountProvider, useAccount } from "./account";
import { eraseCircles, forgetCircles } from "./circles";
import { forgetNote } from "./note";
import { forgetPrayerSettings } from "./prayer-settings";
import { eraseReading, forgetReading } from "./reading";
import { createRemote } from "./remote";
import { combine } from "./rows";
import { PREVIEW_RAMADAN_DAY, sampleData } from "./sample-data";
import { emptyData, erase, leaveEntries, leftEntries, load, onOtherTab, save } from "./storage";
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
  const data = mode === "own" ? rollRamadan(known ?? emptyData(today), today) : sampleData(today, mode === "sample-ramadan");
  return { mode, today, selected: today, data, ready: mode !== "own" || !userId || Boolean(known) };
};

/** The state as of the last change, which can be ahead of what is on screen. */
class Held {
  /** The person's own data, also while they look at the sample. */
  own: AppData;

  constructor(public state: State) {
    this.own = state.data;
  }

  put(change: (s: State) => State): State {
    this.state = change(this.state);
    if (this.state.mode === "own") this.own = this.state.data;
    return this.state;
  }

  keepOwn(data: AppData) {
    this.own = data;
  }
}

/** randomUUID needs a secure page, which a phone on the home network does not have. */
const newId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Coming back to the app fetches the account again, unless that was just done. */
const FRESH = 15_000;

/** What is kept on this device beside the entries themselves. */
const forgetDevice = (userId: string | null) => { forgetPrayerSettings(); forgetNote(); forgetReading(userId); forgetCircles(); };

const browserHasEntries = () => Boolean(load(null)?.data.onboarded);

function useAppStateValue() {
  const { client, user } = useAccount();
  const userId = user?.id ?? null;
  // Read once: syncing tells changes apart by identity, so both must hold the same object.
  const [saved] = useState(() => load(userId));
  const [state, show] = useState(() => start("own", userId, saved?.data));
  const [held] = useState(() => new Held(state));
  const [saveFailed, setSaveFailed] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("saved");
  /** Entries made here before signing in to an account that already had its own. */
  const [unclaimed, setUnclaimed] = useState<false | "ask" | "left">(false);
  const { data, mode } = state;

  const put = useCallback((change: (s: State) => State) => show(held.put(change)), [held]);

  const [sync] = useState(() => {
    if (!client || !userId) return null;
    const engine: Sync = new Sync(createRemote(client, userId), {
      receive(received) {
        const today = toKey(new Date());
        let next = received.onboarded ? rollRamadan(received, today) : received;
        const before = load(null)?.data;
        if (before?.onboarded && !received.onboarded) {
          // A new account starts with what this browser already holds.
          next = before;
          engine.change(next);
          void engine.flush().then((sent) => { if (sent) erase(null); });
        } else {
          setUnclaimed(before?.onboarded ? (leftEntries(userId) ? "left" : "ask") : false);
          engine.change(next);
        }
        put((s) => (s.mode === "own" ? { ...s, data: next, ready: true } : s));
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
    const online = () => void sync.refresh();
    const again = () => { if (document.visibilityState === "visible") void sync.refresh(FRESH); };
    // Leaving the page is the last chance to send; anything unsent goes next time.
    const leave = () => { if (document.visibilityState === "hidden") void sync.flush(); };
    addEventListener("online", online);
    document.addEventListener("visibilitychange", again);
    document.addEventListener("visibilitychange", leave);
    return () => {
      sync.stop();
      removeEventListener("online", online);
      document.removeEventListener("visibilitychange", again);
      document.removeEventListener("visibilitychange", leave);
    };
  }, [sync]);

  /** Changes the data and saves it at once, so nothing that arrives meanwhile can undo it. */
  const edit = useCallback((change: (d: AppData, s: State) => Partial<AppData>) => {
    put((s) => ({ ...s, data: { ...s.data, ...change(s.data, s) } }));
    const { mode, data } = held.state;
    if (mode !== "own" || !data.onboarded) return;
    if (sync) sync.change(data);
    else setSaveFailed(!save(null, data, null));
  }, [held, put, sync]);

  useEffect(() => onOtherTab(userId, (saved) => {
    if (sync && !saved) return; // Signed out elsewhere; the account provider handles it.
    if (sync && saved) sync.adopt(saved.data, saved.synced);
    const data = saved?.data ?? emptyData(toKey(new Date()));
    if (held.state.mode === "own") put((s) => ({ ...s, data }));
    else held.keepOwn(data);
  }), [held, put, sync, userId]);

  // Moves to the new day when the app is left open past midnight.
  useEffect(() => {
    const check = () => {
      const today = toKey(new Date()), s = held.state;
      if (s.mode === "sample-ramadan" || s.today === today) return;
      put((s) => ({ ...s, today, selected: s.selected === s.today || s.selected > today ? today : s.selected }));
      if (rollRamadan(s.data, today) !== s.data) edit((d) => rollRamadan(d, today));
    };
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [edit, held, put]);

  return useMemo(() => {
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
        if (!userId || !sync) return;
        if (!add) {
          leaveEntries(userId);
          return setUnclaimed("left");
        }
        setUnclaimed(false);
        const before = load(null)?.data;
        if (!before) return;
        edit((d) => combine(d, before));
        if (await sync.flush()) erase(null);
        else setUnclaimed(browserHasEntries() && "left");
      },
      today: state.today,
      selected: state.selected,
      select: (selected: DateKey) => put((s) => ({ ...s, selected })),
      setMode: (next: Mode) => {
        const mine = held.own;
        put(() => start(next, userId, sync?.data ?? mine));
      },
      /** Resolves to false when the account could not be reached and nothing was erased. */
      async eraseAll() {
        if (client && userId && !(await eraseReading(client, userId) && await eraseCircles())) return false;
        if (sync && !(await sync.erase())) return false;
        erase(userId);
        forgetDevice(userId);
        put(() => start("own", userId, emptyData(toKey(new Date()))));
        return true;
      },
      /** "unsent" means that signing out now would lose changes. */
      async signOut(): Promise<"done" | "unsent" | "failed"> {
        if (!client || !sync) return "failed";
        if (!(await sync.flush())) return "unsent";
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) return "failed";
        erase(userId);
        forgetDevice(userId);
        return "done";
      },
      async deleteAccount() {
        if (!client) return false;
        const { error } = await client.rpc("delete_my_account");
        if (error) return false;
        sync?.stop();
        erase(userId);
        forgetDevice(userId);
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

      addGoal: (goal: Omit<Goal, "id" | "done" | "createdAt">) => edit((d) => ({ goals: [...d.goals, { ...goal, id: newId(), done: false, createdAt: new Date().toISOString() }] })),
      updateGoal: (id: string, change: Partial<Goal>) =>
        edit((d) => ({ goals: patch(d.goals, id, change.done === undefined ? change : { ...change, doneAt: change.done ? new Date().toISOString() : undefined }) })),
      setGoals: (change: (goals: Goal[]) => Goal[]) => edit((d) => ({ goals: change(d.goals) })),

      addAim: (aim: Omit<Aim, "id" | "current" | "createdAt">) => edit((d) => ({ aims: [...d.aims, { ...aim, id: newId(), current: 0, createdAt: new Date().toISOString() }] })),
      updateAim: (id: string, change: Partial<Aim>) => edit((d) => ({ aims: patch(d.aims, id, change) })),
      setAims: (change: (aims: Aim[]) => Aim[]) => edit((d) => ({ aims: change(d.aims) })),

      // With the id of an earlier practice, starts that one again from today and keeps its past.
      addHabit: (habit: Omit<Habit, "id" | "since"> & { id?: string }) =>
        edit((d, s) => startPractice<Habit>(d, "habits", { ...habit, id: habit.id ?? newId(), since: s.today }, s.today, newId())),
      updateHabit: (id: string, change: Partial<Habit>) => edit((d) => ({ habits: patch(d.habits, id, change) })),
      // Something new can be counted on an earlier day too, when that is the day on screen.
      addDhikr: (dhikr: Omit<Dhikr, "id" | "since"> & { id?: string }) =>
        edit((d, s) => startPractice<Dhikr>(d, "dhikr", { ...dhikr, id: dhikr.id ?? newId(), since: s.selected < s.today ? s.selected : s.today }, s.today, newId())),
      updateDhikr: (id: string, change: Partial<Dhikr>) => edit((d) => ({ dhikr: patch(d.dhikr, id, change) })),

      setRamadan: (ramadan: RamadanSettings) => edit(() => ({ ramadan })),
      // Days that have passed keep the target they had, including empty ones that can still be filled in.
      setQuranTarget: (quranTarget: number) =>
        edit((d, s) => {
          const logs = { ...d.logs };
          const from = trackedFrom(d, s.today);
          for (let i = 1; i < 7; i++) if (addDays(s.today, -i) >= from) logs[addDays(s.today, -i)] ??= EMPTY_DAY;
          for (const [date, log] of Object.entries(logs)) if (date < s.today && !log.quranTarget) logs[date] = { ...log, quranTarget: d.quranTarget };
          return { quranTarget, logs };
        }),
    };
  }, [data, mode, saveFailed, syncStatus, unclaimed, client, edit, held, put, sync, userId, state.ready, state.today, state.selected]);
}

const Context = createContext<ReturnType<typeof useAppStateValue> | null>(null);

const noSubscription = () => () => {};

/**
 * Waits for the browser, because "today" depends on the user's time zone. `quiet` waits without
 * showing it, for pages that need no entries.
 */
export function AppStateProvider({ quiet = false, children }: { quiet?: boolean; children: React.ReactNode }) {
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  return inBrowser ? <AccountProvider quiet={quiet}><ForPerson quiet={quiet}>{children}</ForPerson></AccountProvider> : quiet ? null : <Splash />;
}

/** Starts afresh for each person, so nobody ever sees the previous one's data. */
function ForPerson({ quiet, children }: { quiet: boolean; children: React.ReactNode }) {
  const { user } = useAccount();
  return <Provider key={user?.id ?? "browser"} quiet={quiet}>{children}</Provider>;
}

function Provider({ quiet, children }: { quiet: boolean; children: React.ReactNode }) {
  const value = useAppStateValue();
  if (!value.ready && quiet) return null;
  if (!value.ready) return value.syncStatus === "waiting" ? <Unreachable retry={value.retry} /> : <ShellSkeleton />;
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Only on a device that has never opened this account before. */
function Unreachable({ retry }: { retry: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center">
      <Message title="We could not reach your account" action={<Button onClick={retry}>Try again</Button>}>Your entries are safe. Check your connection and try again.</Message>
    </main>
  );
}

export function useAppState() {
  const value = useContext(Context);
  if (!value) throw new Error("useAppState must be used inside AppStateProvider");
  return value;
}
