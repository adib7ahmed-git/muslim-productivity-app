import type { DateKey } from "./dates";
import type { DayLog, RamadanSettings } from "./progress";

export type Priority = "high" | "medium" | "low";

/** Something to do on one day. */
export type Goal = {
  id: string;
  title: string;
  date: DateKey;
  priority: Priority;
  deadline?: DateKey;
  done: boolean;
  doneAt?: string;
  /** Keeps the list in the order it was written, on every device. */
  createdAt?: string;
};

/** A longer goal that is reached in counted steps, such as 3 of 12 books. */
export type Aim = { id: string; title: string; target: number; current: number; due?: DateKey; createdAt?: string };

/**
 * Practices are never erased from history: `since` and `until` say on which days
 * they applied, so removing one today leaves past days as they were.
 */
type Lasting = { id: string; since: DateKey; until?: DateKey };
export type Habit = Lasting & {
  title: string;
  kind: "sunnah" | "personal";
  /** Weekdays it applies to (0 is Sunday). Every day when absent. */
  days?: number[];
};
export type Dhikr = Lasting & { label: string; arabic?: string; target: number };

/** Everything that is saved for one person. */
export type AppData = {
  version: 1;
  name: string;
  onboarded: boolean;
  startedOn: DateKey;
  logs: Record<DateKey, DayLog>;
  goals: Goal[];
  aims: Aim[];
  habits: Habit[];
  dhikr: Dhikr[];
  /** The Ramadan the app is counting: the coming one, the current one, or one that ended recently. */
  ramadan: RamadanSettings;
  /** Earlier ones, so that past days keep the dates they were lived by. */
  pastRamadans: RamadanSettings[];
  quranTarget: number;
  /** Days to shift the calculated Hijri date, to follow local moon sighting. */
  hijriOffset: number;
};
