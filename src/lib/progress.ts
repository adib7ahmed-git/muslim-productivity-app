import { addDays, daysBetween, type DateKey } from "./dates";

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Prayer = (typeof PRAYERS)[number];

/** Pages in the standard Madinah mushaf. */
export const MUSHAF_PAGES = 604;

export type DayLog = {
  prayers: Partial<Record<Prayer, boolean>>;
  pages: number;
  fast?: "kept" | "missed";
  taraweeh?: boolean;
  /** Prayer and fasting do not count towards progress on an exempt day. */
  exempt?: boolean;
  /** One line the person writes for the day. */
  intention?: string;
  /** Planned ahead on the fasting calendar. */
  fastIntended?: boolean;
  /** Counts by dhikr id. */
  dhikr?: Record<string, number>;
  /** The Quran target on this day, kept when the target changes later. */
  quranTarget?: number;
  /** Completed habits by habit id. */
  habits?: Record<string, boolean>;
};

export type RamadanSettings = { start: DateKey; length: 29 | 30 };

export const EMPTY_DAY: DayLog = { prayers: {}, pages: 0 };

/** Day number in Ramadan, or null when the date is outside it. */
export function ramadanDay(date: DateKey, { start, length }: RamadanSettings): number | null {
  const day = daysBetween(start, date) + 1;
  return day >= 1 && day <= length ? day : null;
}

/** Five prayers and the Quran target, plus the fast during Ramadan. */
export function dayProgress(log: DayLog, quranTarget: number, inRamadan: boolean) {
  const items = [log.pages >= quranTarget];
  if (!log.exempt) {
    items.push(...PRAYERS.map((p) => Boolean(log.prayers[p])));
    if (inRamadan) items.push(log.fast === "kept");
  }
  const done = items.filter(Boolean).length;
  return { done, total: items.length, percent: Math.round((done / items.length) * 100) };
}

export function ramadanTotals(
  logs: Record<DateKey, DayLog>,
  settings: RamadanSettings,
  today: DateKey,
) {
  let kept = 0, missed = 0, exempt = 0, taraweeh = 0, pages = 0;
  for (let i = 0; i < settings.length; i++) {
    const date = addDays(settings.start, i);
    if (date > today) break;
    const log = logs[date];
    if (!log) continue;
    if (log.exempt) exempt++;
    else if (log.fast === "kept") kept++;
    else if (log.fast === "missed") missed++;
    if (log.taraweeh) taraweeh++;
    pages += log.pages;
  }
  const elapsed = Math.min(Math.max(daysBetween(settings.start, today) + 1, 0), settings.length);
  // Today still counts as a reading day.
  const daysLeft = settings.length - Math.max(elapsed - 1, 0);
  const readBeforeToday = pages - (elapsed > 0 ? logs[today]?.pages ?? 0 : 0);
  const pagesPerDay = Math.ceil(Math.max(MUSHAF_PAGES - readBeforeToday, 0) / Math.max(daysLeft, 1));
  return { kept, missed, exempt, taraweeh, pages, elapsed, pagesPerDay };
}
