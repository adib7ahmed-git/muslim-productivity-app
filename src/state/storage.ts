import { toKey, type DateKey } from "@/lib/dates";
import { expectedRamadan } from "@/lib/progress";
import type { AppData } from "@/lib/types";

/** Entries made without an account. Signed-in people have a key of their own. */
const BROWSER = "niyyah:v1";
/** The account that this browser's earlier entries were kept out of. */
const LEFT = "niyyah:left-entries";
const keyFor = (userId: string | null) => (userId ? `niyyah:account:${userId}` : BROWSER);

/** `synced` is what the account last had, so unsent changes survive a closed page. */
export type Saved = { data: AppData; synced: AppData | null };

/** A new person's data: nothing recorded, no sample content. */
export function emptyData(today: DateKey): AppData {
  return {
    version: 1,
    name: "",
    onboarded: false,
    startedOn: today,
    logs: {},
    goals: [],
    aims: [],
    habits: [],
    dhikr: [],
    // Calculated; the person confirms it once the moon is sighted.
    ramadan: expectedRamadan(today),
    pastRamadans: [],
    quranTarget: 2,
    hijriOffset: 0,
  };
}

function check(saved: AppData): AppData {
  const lists = [saved?.goals, saved?.aims, saved?.habits, saved?.dhikr];
  if (saved?.version !== 1 || !saved.logs || typeof saved.logs !== "object" || !saved.ramadan?.start || !lists.every(Array.isArray)) throw new Error("Unknown format");
  return { ...emptyData(toKey(new Date())), ...saved };
}

export function load(userId: string | null): Saved | null {
  const key = keyFor(userId);
  let text: string | null = null;
  try {
    text = localStorage.getItem(key);
    if (!text) return null;
    if (!userId) return { data: check(JSON.parse(text)), synced: null };
    const { data, synced } = JSON.parse(text) as { data: AppData; synced: AppData | "same" };
    const checked = check(data);
    return { data: checked, synced: synced === "same" ? checked : check(synced) };
  } catch {
    // Keep a copy of anything unreadable, so that saving again never destroys it.
    try {
      if (text) localStorage.setItem(`${key}:unreadable`, text);
    } catch {}
    return null;
  }
}

/** Returns false when the browser refuses to store anything, as in some private windows. */
export function save(userId: string | null, data: AppData, synced: AppData | null): boolean {
  try {
    const value = userId ? { data, synced: synced === data ? "same" : synced } : data;
    localStorage.setItem(keyFor(userId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function erase(userId: string | null) {
  try {
    localStorage.removeItem(keyFor(userId));
    localStorage.removeItem(LEFT);
  } catch {}
}

/** The person chose not to add this browser's earlier entries to that account. */
export function leftEntries(userId: string): boolean {
  try {
    return localStorage.getItem(LEFT) === userId;
  } catch {
    return false;
  }
}
export function leaveEntries(userId: string) {
  try {
    localStorage.setItem(LEFT, userId);
  } catch {}
}

/** Calls back when another tab saves or erases, so two open tabs never disagree. */
export function onOtherTab(userId: string | null, callback: (saved: Saved | null) => void) {
  const listen = (event: StorageEvent) => {
    if (event.key === keyFor(userId) || event.key === null) callback(load(userId));
  };
  addEventListener("storage", listen);
  return () => removeEventListener("storage", listen);
}
