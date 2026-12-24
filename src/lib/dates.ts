/** Calendar dates are plain "YYYY-MM-DD" strings in the user's own time zone. */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, "0");

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon avoids daylight-saving changes moving a date by a day. */
export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000);
}

export function formatDate(key: DateKey, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", options).format(fromKey(key));
}

/** "Thursday 24 December". */
export const longDate = (key: DateKey) => formatDate(key, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");

const HIJRI = new Intl.DateTimeFormat("en-GB-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" });
const HIJRI_NUMERIC = new Intl.DateTimeFormat("en-GB-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" });

/**
 * Calculated (Umm al-Qura) date. Local moon sighting can differ by a day or two,
 * so people can shift it with `offset`.
 */
export function hijriDate(key: DateKey, offset = 0): string {
  return HIJRI.format(fromKey(addDays(key, offset))).replace(/\s*(AH|ERA\d)$/, "");
}

export function hijriDayMonth(key: DateKey, offset = 0): { day: number; month: number } {
  const parts = HIJRI_NUMERIC.formatToParts(fromKey(addDays(key, offset)));
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { day: part("day"), month: part("month") };
}

/** 0 is Sunday, as in JavaScript. */
export const weekday = (key: DateKey) => fromKey(key).getDay();

/** The `count` days that end on `last`, oldest first. */
export const daysUpTo = (last: DateKey, count: number) => Array.from({ length: count }, (_, i) => addDays(last, i - count + 1));
