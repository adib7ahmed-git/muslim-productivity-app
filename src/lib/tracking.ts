import { addDays, daysUpTo, weekday, type DateKey } from "./dates";
import { dayProgress, EMPTY_DAY, PRAYERS, ramadanDay } from "./progress";
import type { AppData, Dhikr, Habit } from "./types";

const applies = (item: Dhikr | Habit, date: DateKey) =>
  date >= item.since && (!item.until || date < item.until) && (!("days" in item) || !item.days || item.days.includes(weekday(date)));

export const dhikrOn = (data: AppData, date: DateKey) => data.dhikr.filter((d) => applies(d, date));
export const habitsOn = (data: AppData, date: DateKey, kind?: Habit["kind"]) =>
  data.habits.filter((h) => applies(h, date) && (!kind || h.kind === kind));

/** Changing the target never rewrites a day that has passed. */
export const quranTargetOn = (data: AppData, date: DateKey) => data.logs[date]?.quranTarget ?? data.quranTarget;

export type Part = { key: "prayers" | "quran" | "fast" | "dhikr" | "habits" | "goals"; label: string; done: number; total: number };

/** Everything that counts towards one day, by kind. Kinds with nothing in them are left out. */
export function daySummary(data: AppData, date: DateKey) {
  const log = data.logs[date] ?? EMPTY_DAY;
  const inRamadan = ramadanDay(date, data.ramadan) !== null;
  const habits = habitsOn(data, date);
  const dhikr = dhikrOn(data, date);
  const goals = data.goals.filter((g) => g.date === date);
  const all: Part[] = [
    { key: "prayers", label: "Prayers", done: PRAYERS.filter((p) => log.prayers[p]).length, total: log.exempt ? 0 : PRAYERS.length },
    { key: "fast", label: "Fast", done: Number(log.fast === "kept"), total: Number(inRamadan && !log.exempt) },
    { key: "quran", label: "Quran", done: Number(log.pages >= quranTargetOn(data, date)), total: 1 },
    { key: "dhikr", label: "Dhikr", done: dhikr.filter((d) => (log.dhikr?.[d.id] ?? 0) >= d.target).length, total: dhikr.length },
    { key: "habits", label: "Habits", done: habits.filter((h) => log.habits?.[h.id]).length, total: habits.length },
    { key: "goals", label: "Goals", done: goals.filter((g) => g.done).length, total: goals.length },
  ];
  const parts = all.filter((p) => p.total > 0);
  const sum = (field: "done" | "total") => parts.reduce((n, p) => n + p[field], 0);
  const done = sum("done"), total = sum("total");
  return { parts, done, total, percent: Math.round((done / total) * 100) };
}

/** Worship only: prayers, Quran, the Ramadan fast, dhikr and sunnah habits. */
export function worshipProgress(data: AppData, date: DateKey) {
  const log = data.logs[date] ?? EMPTY_DAY;
  const base = dayProgress(log, quranTargetOn(data, date), ramadanDay(date, data.ramadan) !== null);
  const dhikr = dhikrOn(data, date), sunnah = habitsOn(data, date, "sunnah");
  const done = base.done + dhikr.filter((d) => (log.dhikr?.[d.id] ?? 0) >= d.target).length + sunnah.filter((h) => log.habits?.[h.id]).length;
  const total = base.total + dhikr.length + sunnah.length;
  return { done, total, percent: Math.round((done / total) * 100) };
}

/** One practice over time. `on` is 0 to 1, or null when it did not apply that day. */
export type Track = { id: string; label: string; on: (date: DateKey) => number | null };

export function tracks(data: AppData): { prayers: Track[]; practices: Track[] } {
  const log = (date: DateKey) => data.logs[date] ?? EMPTY_DAY;
  const lasting = (item: Dhikr | Habit, label: string, done: (date: DateKey) => boolean): Track => ({
    id: item.id, label, on: (date) => (applies(item, date) ? Number(done(date)) : null),
  });
  return {
    prayers: PRAYERS.map((p) => ({ id: p, label: p, on: (date) => (log(date).exempt ? null : Number(Boolean(log(date).prayers[p]))) })),
    practices: [
      { id: "prayers", label: "Five prayers", on: (date) => (log(date).exempt ? null : PRAYERS.filter((p) => log(date).prayers[p]).length / PRAYERS.length) },
      { id: "quran", label: "Quran", on: (date) => Number(log(date).pages >= quranTargetOn(data, date)) },
      ...data.dhikr.filter((d) => !d.until).map((d) => lasting(d, d.label, (date) => (log(date).dhikr?.[d.id] ?? 0) >= d.target)),
      ...data.habits.filter((h) => !h.until).map((h) => lasting(h, h.title, (date) => Boolean(log(date).habits?.[h.id]))),
    ],
  };
}

/** The first day that counts: when the person joined, or earlier if they filled in earlier days. */
export function trackedFrom(data: AppData): DateKey {
  return Object.entries(data.logs).reduce(
    (first, [date, log]) => (date < first && (log.pages > 0 || PRAYERS.some((p) => log.prayers[p])) ? date : first),
    data.startedOn,
  );
}

/**
 * Consistency over some days. Days before tracking began and days when the practice
 * did not apply are left out, and today only counts once it is complete.
 */
export function consistency(track: Track, days: DateKey[], today: DateKey, from: DateKey) {
  const values = days
    .filter((d) => d >= from && d <= today)
    .map((d) => ({ d, v: track.on(d) }))
    .filter(({ d, v }) => v !== null && (d !== today || v === 1))
    .map(({ v }) => v as number);
  const complete = values.filter((v) => v === 1).length;
  return { complete, days: values.length, rate: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null };
}

/** Days in a row. Days that do not apply are skipped, and an unfinished today does not end a streak. */
export function streak(track: Track, today: DateKey, from: DateKey) {
  let run = 0, best = 0;
  for (let d = from; d <= today; d = addDays(d, 1)) {
    const v = track.on(d);
    if (v === null || (d === today && v < 1)) continue;
    run = v === 1 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current: run, best };
}

export type Insight = { title: string; body: string };

/** Plain observations about the period. Needs at least three days of records. */
export function insights(data: AppData, today: DateKey, length: number): Insight[] {
  const from = trackedFrom(data);
  const days = daysUpTo(today, length);
  const { prayers, practices } = tracks(data);
  const rated = (list: Track[], over = days) =>
    list.map((track) => ({ track, ...consistency(track, over, today, from) }))
      .filter((r): r is typeof r & { rate: number } => r.rate !== null && r.days >= 3)
      .sort((a, b) => b.rate - a.rate);
  const pct = (rate: number) => `${Math.round(rate * 100)}%`;
  const found: Insight[] = [];

  const ranked = rated(practices);
  const strongest = ranked[0], weakest = ranked.at(-1);
  if (strongest && strongest.rate >= 0.5) {
    found.push({ title: `Steadiest: ${strongest.track.label}`, body: `${pct(strongest.rate)} over the last ${strongest.days} recorded days.` });
  }
  if (weakest && weakest !== strongest && weakest.rate < 0.8) {
    const counted = weakest.track.id === "quran" || data.dhikr.some((d) => d.id === weakest.track.id);
    const tip = counted ? "A smaller daily target can make it easier to return to." : "Tying it to a fixed moment in your day can help.";
    found.push({ title: `Most room to grow: ${weakest.track.label}`, body: `${pct(weakest.rate)} so far. ${tip}` });
  }
  const byPrayer = rated(prayers), hardest = byPrayer.at(-1);
  if (hardest && hardest.rate < 0.9 && hardest.rate < byPrayer[0].rate) {
    found.push({ title: `A prayer to focus on: ${hardest.track.label}`, body: `Recorded on ${hardest.complete} of ${hardest.days} days.` });
  }
  const before = daysUpTo(addDays(today, -length), length);
  if (before[0] >= from) {
    const mean = (list: { rate: number }[]) => list.reduce((n, r) => n + r.rate, 0) / list.length;
    const past = rated(practices, before);
    if (ranked.length && past.length) {
      const change = Math.round((mean(ranked) - mean(past)) * 100);
      if (change >= 3) found.push({ title: `Up ${change} points on the ${length} days before`, body: "Your practices are becoming more regular." });
      else if (change <= -3) found.push({ title: "A quieter stretch than before", body: `${-change} points below the previous ${length} days. Today is a good day to begin again.` });
    }
  }
  return found;
}
