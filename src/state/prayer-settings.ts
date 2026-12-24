"use client";

import { useSyncExternalStore } from "react";
import { MAX_ADJUST, METHODS, type PrayerSettings } from "@/lib/prayer-times";
import { PRAYERS } from "@/lib/progress";

/**
 * Where the person is, and how their mosque calculates. Kept on this device only, never in the
 * account: a phone travels while a computer stays at home, and a location is nobody else's business.
 */
const KEY = "niyyah:prayer-times";
const listeners = new Set<() => void>();
let text: string | null | undefined, value: PrayerSettings | null = null;

function parse(saved: string | null): PrayerSettings | null {
  try {
    const s = JSON.parse(saved ?? "null") as PrayerSettings | null;
    if (!s || !(s.method in METHODS) || !(Math.abs(s.place.lat) <= 90) || !(Math.abs(s.place.lng) <= 180)) return null;
    new Intl.DateTimeFormat("en", { timeZone: s.place.timeZone });
    const adjust = Object.fromEntries(PRAYERS.map((p) => [p, Math.min(Math.max(Math.round(Number(s.adjust?.[p])) || 0, -MAX_ADJUST), MAX_ADJUST)]).filter(([, n]) => n));
    return { place: s.place, method: s.method, asr: s.asr === "hanafi" ? "hanafi" : "standard", adjust };
  } catch {
    return null;
  }
}

/** The same object until something changes, as React expects. */
function read() {
  let now = text;
  try { now = localStorage.getItem(KEY); } catch {}
  if (now !== text) { text = now; value = parse(now ?? null); }
  return value;
}

function put(next: string | null) {
  try {
    if (next === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {
    // A browser that refuses to store anything still shows the times until the page closes.
    text = next; value = parse(next);
  }
  listeners.forEach((l) => l());
}

export const setPrayerSettings = (settings: PrayerSettings) => put(JSON.stringify(settings));
export const forgetPrayerSettings = () => put(null);

function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => { listeners.delete(listener); removeEventListener("storage", listener); };
}

export const usePrayerSettings = () => useSyncExternalStore(subscribe, read, () => null);
