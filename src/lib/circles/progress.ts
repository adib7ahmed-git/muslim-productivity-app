import { addDays, daysBetween, daysUpTo, weekday, type DateKey } from "@/lib/dates";
import type { Challenge } from "./types";

/**
 * How far someone is with their own challenges. It counts what they recorded and nothing else, and
 * no number here is ever compared with another person's.
 */
type Exempt = (date: DateKey) => boolean;
const never: Exempt = () => false;

export type Stage = "coming" | "open" | "finished";
export const stage = (c: Challenge, today: DateKey): Stage =>
  c.closed || (c.endsOn !== null && c.endsOn < today) ? "finished" : c.startsOn > today ? "coming" : "open";

/** Weeks are counted from the first day of the challenge, so none of them is cut short at the start. */
const week = (c: Challenge, date: DateKey) => Math.floor(daysBetween(c.startsOn, date) / 7);
const isPlanned = (c: Challenge, date: DateKey) => c.frequency !== "custom" || Boolean(c.weekdays?.includes(weekday(date)));

/**
 * How many check-ins a challenge asks for up to a day. The database has the same rule in
 * circle_planned. Days that someone marked as exempt are left out: that is known on this device
 * only, and the Circle is never told.
 */
export function planned(c: Challenge, until: DateKey | null = c.endsOn, exempt: Exempt = never): number {
  if (!until || until < c.startsOn) return 0;
  const last = c.endsOn && c.endsOn < until ? c.endsOn : until, days = daysBetween(c.startsOn, last) + 1;
  if (c.frequency === "weekly") return Math.floor(days / 7) * c.times! + Math.min(days % 7, c.times!);
  return daysUpTo(last, days).filter((d) => isPlanned(c, d) && !exempt(d)).length;
}

/** Check-ins that count. More than a week asks for does not make up for another week. */
export function done(c: Challenge): number {
  const met = c.days.filter((d) => d.met);
  if (c.kind === "together") return met.reduce((sum, d) => sum + d.amount, 0);
  if (c.frequency !== "weekly") return met.length;
  const weeks = new Map<number, number>();
  for (const { date } of met) weeks.set(week(c, date), (weeks.get(week(c, date)) ?? 0) + 1);
  return [...weeks.values()].reduce((sum, n) => sum + Math.min(n, c.times!), 0);
}

export const doneThisWeek = (c: Challenge, today: DateKey) => c.days.filter((d) => d.met && week(c, d.date) === week(c, today)).length;
export const on = (c: Challenge, date: DateKey) => c.days.find((d) => d.date === date);

/** Whether a day can be recorded: in the challenge, not in the future, and at most a week ago. */
export const canRecord = (c: Challenge, date: DateKey, today: DateKey) =>
  !c.closed && date >= c.startsOn && date <= today && date >= addDays(today, -7) && (!c.endsOn || date <= c.endsOn) && isPlanned(c, date);

/** Belongs on today's list, ticked or not. A week that already has its days asks for nothing more. */
export const forToday = (c: Challenge, today: DateKey) =>
  c.kind === "each" && c.mine !== null && canRecord(c, today, today) && (Boolean(on(c, today)) || c.frequency !== "weekly" || doneThisWeek(c, today) < c.times!);
export const isOpen = (c: Challenge, today: DateKey) => forToday(c, today) && !on(c, today);

/** The last seven days: what was planned, and what was done. A weekly challenge counts on the days it was done. */
export function lastWeek(challenges: Challenge[], today: DateKey, exempt: Exempt = never) {
  const mine = challenges.filter((c) => c.kind === "each" && c.mine !== null);
  return daysUpTo(today, 7).map((date) => {
    const within = mine.filter((c) => date >= c.startsOn && (!c.endsOn || date <= c.endsOn));
    const met = within.filter((c) => on(c, date)?.met);
    const asked = within.filter((c) => met.includes(c) || (c.frequency !== "weekly" && !c.closed && isPlanned(c, date) && !exempt(date)));
    return { date, done: met.length, total: asked.length };
  });
}

/** The same numbers that share_milestone accepts. */
export const MILESTONES = [1, 7, 14, 30, 60, 100];
export const milestones = (c: Challenge) => MILESTONES.filter((n) => c.days.filter((d) => d.met).length >= n);

export const percent = (value: number, max: number) => (max > 0 ? Math.min(100, Math.floor((value / max) * 100)) : 0);
