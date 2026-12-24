"use client";

import { toKey, type DateKey } from "@/lib/dates";
import { nextPrayer, timesOn } from "@/lib/prayer-times";
import { ramadanDay } from "@/lib/progress";
import { seasons } from "@/lib/tracking";
import { useAppState } from "./app-state";
import { useNow } from "./now";
import { usePrayerSettings } from "./prayer-settings";

/** The selected day's prayer times and, when that day is today, what comes next. */
export function usePrayerTimes() {
  const { data, today, selected } = useAppState();
  const settings = usePrayerSettings();
  const now = useNow();
  const on = (date: DateKey) => settings && timesOn(date, settings, seasons(data).some((r) => ramadanDay(date, r) !== null));
  // The Ramadan sample pretends that it is another day, so there is nothing to count down to.
  const live = selected === today && today === toKey(now);
  return { settings, now, live, times: on(selected), next: live ? nextPrayer(now, today, on) : null };
}
