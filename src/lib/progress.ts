import { addDays, daysBetween, hijriDayMonth, type DateKey } from "./dates";

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Prayer = (typeof PRAYERS)[number];

/** Pages in the standard Madinah mushaf. */
export const MUSHAF_PAGES = 604;

export type DayLog = {
  prayers: Partial<Record<Prayer, boolean>>;
  pages: number;
  fast?: "kept" | "missed";
  taraweeh?: boolean;
  /** Prayer and fasting are not expected on an exempt day. Any that are recorded still count. */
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

/** How long a finished Ramadan stays on screen before the next one takes its place. */
const KEEP = 40;

const hasPassed = ({ start, length }: RamadanSettings, today: DateKey) => daysBetween(start, today) >= length + KEEP;

/** The calculated (Umm al-Qura) Ramadan to count: current, recently finished, or next. */
export function expectedRamadan(today: DateKey): RamadanSettings {
  const monthOf = (date: DateKey) => hijriDayMonth(date).month;
  for (let date = addDays(today, -30 - KEEP); ; date = addDays(date, 1)) {
    if (monthOf(date) !== 9 || monthOf(addDays(date, -1)) === 9) continue;
    const found: RamadanSettings = { start: date, length: monthOf(addDays(date, 29)) === 9 ? 30 : 29 };
    if (!hasPassed(found, today)) return found;
  }
}

/** Moves on to the next Ramadan once the last one is well past. Returns the same object when nothing changes. */
export function rollRamadan<T extends { ramadan: RamadanSettings; pastRamadans: RamadanSettings[] }>(data: T, today: DateKey): T {
  if (!hasPassed(data.ramadan, today)) return data;
  return { ...data, ramadan: expectedRamadan(today), pastRamadans: [...data.pastRamadans, data.ramadan] };
}

/** Day number in Ramadan, or null when the date is outside it. */
export function ramadanDay(date: DateKey, { start, length }: RamadanSettings): number | null {
  const day = daysBetween(start, date) + 1;
  return day >= 1 && day <= length ? day : null;
}

/** Five prayers and the Quran target, plus the fast during Ramadan. */
export function dayProgress(log: DayLog, quranTarget: number, inRamadan: boolean) {
  const prayers = PRAYERS.map((p) => Boolean(log.prayers[p]));
  // Nothing is expected on an exempt day, but a prayer that was prayed still counts.
  const items = [log.pages >= quranTarget, ...(log.exempt ? prayers.filter(Boolean) : prayers)];
  if (inRamadan && !log.exempt) items.push(log.fast === "kept");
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
  const readBeforeToday = pages - (ramadanDay(today, settings) ? logs[today]?.pages ?? 0 : 0);
  const pagesPerDay = Math.ceil(Math.max(MUSHAF_PAGES - readBeforeToday, 0) / Math.max(daysLeft, 1));
  return { kept, missed, exempt, taraweeh, pages, elapsed, pagesPerDay };
}

/** Every page recorded, as the way through the mushaf: how often it was completed, and the pages since. */
export function throughMushaf(logs: Record<DateKey, DayLog>) {
  const total = Object.values(logs).reduce((n, log) => n + log.pages, 0);
  return { times: Math.floor(total / MUSHAF_PAGES), pages: total % MUSHAF_PAGES };
}
