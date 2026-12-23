import { addDays, daysBetween, hijriDayMonth, weekday, type DateKey } from "./dates";
import { ramadanDay } from "./progress";
import { seasons } from "./tracking";
import type { AppData } from "./types";

export type FastKind = "ramadan" | "eid" | "tashriq" | "white" | "mon-thu" | "other";

export const FAST_LABEL: Record<FastKind, string> = {
  ramadan: "Ramadan",
  eid: "Eid",
  tashriq: "Day of Tashriq",
  white: "Ayyam al-Beed",
  "mon-thu": "Monday or Thursday",
  other: "Voluntary",
};

type Settings = Pick<AppData, "ramadan" | "pastRamadans" | "hijriOffset">;

/** What kind of fasting day a date is. The two Eids and the days of Tashriq are never suggested. */
export function fastKind(date: DateKey, settings: Settings): FastKind {
  const own = seasons(settings);
  if (own.some((r) => ramadanDay(date, r) !== null)) return "ramadan";
  if (own.some((r) => date === addDays(r.start, r.length))) return "eid";
  const { day, month } = hijriDayMonth(date, settings.hijriOffset);
  // Near the person's own Ramadan dates, those win over the calculated month.
  const nearOwnRamadan = own.some((r) => Math.abs(daysBetween(r.start, date)) < 40);
  if (month === 9 && !nearOwnRamadan) return "ramadan";
  if ((month === 10 && day === 1 && !nearOwnRamadan) || (month === 12 && day === 10)) return "eid";
  if (month === 12 && day >= 11 && day <= 13) return "tashriq";
  if (day >= 13 && day <= 15) return "white";
  return [1, 4].includes(weekday(date)) ? "mon-thu" : "other";
}

export const isSuggested = (kind: FastKind) => kind === "white" || kind === "mon-thu";

export function nextSuggested(today: DateKey, settings: Settings, count: number) {
  const found: { date: DateKey; kind: FastKind }[] = [];
  for (let i = 1; found.length < count && i <= 90; i++) {
    const date = addDays(today, i), kind = fastKind(date, settings);
    if (isSuggested(kind)) found.push({ date, kind });
  }
  return found;
}

export function fastTotals(data: AppData, today: DateKey) {
  const totals = { month: 0, year: 0, white: 0, monThu: 0, ramadan: 0 };
  for (const [date, log] of Object.entries(data.logs)) {
    if (log.fast !== "kept" || log.exempt || date > today || date.slice(0, 4) !== today.slice(0, 4)) continue;
    const kind = fastKind(date, data);
    if (kind === "ramadan") { totals.ramadan++; continue; }
    totals.year++;
    if (date.slice(0, 7) === today.slice(0, 7)) totals.month++;
    if (kind === "white") totals.white++;
    if ([1, 4].includes(weekday(date))) totals.monThu++;
  }
  return totals;
}
