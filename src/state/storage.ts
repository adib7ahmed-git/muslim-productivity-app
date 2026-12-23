import { toKey, type DateKey } from "@/lib/dates";
import type { AppData } from "@/lib/types";

const KEY = "niyyah:v1";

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
    // Expected start of Ramadan 1448; the person confirms it once the moon is sighted.
    ramadan: { start: "2027-02-08", length: 30 },
    quranTarget: 2,
    hijriOffset: 0,
  };
}

function parse(text: string | null): AppData | null {
  if (!text) return null;
  const saved = JSON.parse(text) as AppData;
  if (saved?.version !== 1 || typeof saved.logs !== "object") throw new Error("Unknown format");
  return { ...emptyData(toKey(new Date())), ...saved };
}

export function load(): AppData | null {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    return parse(text);
  } catch {
    // Keep a copy of anything unreadable, so that saving again never destroys it.
    try {
      if (text) localStorage.setItem(`${KEY}:unreadable`, text);
    } catch {}
    return null;
  }
}

/** Returns false when the browser refuses to store anything, as in some private windows. */
export function save(data: AppData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function erase() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** Calls back when another tab saves or erases, so two open tabs never disagree. */
export function onOtherTab(callback: (data: AppData | null) => void) {
  const listen = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) callback(load());
  };
  addEventListener("storage", listen);
  return () => removeEventListener("storage", listen);
}
