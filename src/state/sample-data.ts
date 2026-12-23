import { addDays, type DateKey } from "@/lib/dates";
import { PRAYERS, type DayLog, type RamadanSettings } from "@/lib/progress";

export type Priority = "high" | "medium" | "low";
export type Goal = {
  id: string;
  title: string;
  date: DateKey;
  priority: Priority;
  deadline?: DateKey;
  done: boolean;
};

/** Expected start; confirmed by the user once the moon is sighted. */
export const RAMADAN: RamadanSettings = { start: "2027-02-08", length: 30 };

/** The "during Ramadan" preview pretends that today is day 12. */
export const PREVIEW_RAMADAN_DAY = addDays(RAMADAN.start, 11);

function day(missing: number[], pages: number, extra: Partial<DayLog> = {}): DayLog {
  return {
    prayers: Object.fromEntries(PRAYERS.map((p, i) => [p, !missing.includes(i)])),
    pages,
    ...extra,
  };
}

export function sampleLogs(today: DateKey, ramadan: boolean): Record<DateKey, DayLog> {
  if (!ramadan) {
    const past = [day([0], 4), day([], 5), day([2, 4], 2), day([], 4), day([0], 4), day([], 6)];
    const logs = Object.fromEntries(past.map((d, i) => [addDays(today, i - past.length), d]));
    logs[today] = day([2, 3, 4], 2);
    return logs;
  }
  const kept = (pages: number, taraweeh = true, missing: number[] = []) =>
    day(missing, pages, { fast: "kept", taraweeh });
  const days = [
    kept(20), kept(22), kept(20, false), kept(18), kept(24), day([1], 12, { fast: "missed", taraweeh: false }),
    kept(20), kept(21), kept(16, false, [0]), kept(20), kept(22),
    day([2, 3, 4], 8),
  ];
  return Object.fromEntries(days.map((d, i) => [addDays(RAMADAN.start, i), d]));
}

export function sampleGoals(today: DateKey): Goal[] {
  const yesterday = addDays(today, -1);
  return [
    { id: "g1", title: "Finish the project proposal", date: today, priority: "high", deadline: addDays(today, 1), done: false },
    { id: "g2", title: "Call my parents", date: today, priority: "medium", done: true },
    { id: "g3", title: "30-minute walk after lunch", date: today, priority: "low", done: false },
    { id: "g4", title: "Plan the week's meals", date: yesterday, priority: "medium", done: true },
    { id: "g5", title: "Read one chapter", date: yesterday, priority: "low", done: true },
  ];
}
