import { SUNNAH } from "./content";
import { addDays, daysUpTo, weekday, type DateKey } from "./dates";
import { dayProgress, EMPTY_DAY, PRAYERS, ramadanDay } from "./progress";
import type { AppData, Dhikr, Habit, Goal } from "./types";

const applies = (item: Dhikr | Habit, date: DateKey) =>
  date >= item.since && (!item.until || date < item.until) && (!("days" in item) || !item.days || item.days.includes(weekday(date)));

export const dhikrOn = (data: AppData, date: DateKey) => data.dhikr.filter((d) => applies(d, date));

const isPrayer = (h: Habit) => h.kind === "sunnah" && SUNNAH.some((p) => p.id === h.id || p.title === h.title);
/** A sunnah prayer is not expected on an exempt day, but counts if it was recorded. */
const expected = (data: AppData, h: Habit, date: DateKey) =>
  applies(h, date) && !(data.logs[date]?.exempt && isPrayer(h) && !data.logs[date].habits?.[h.id]);

export const habitsOn = (data: AppData, date: DateKey, kind?: Habit["kind"]) =>
  data.habits.filter((h) => expected(data, h, date) && (!kind || h.kind === kind));

/** Every Ramadan the person has kept dates for. */
export const seasons = (data: Pick<AppData, "ramadan" | "pastRamadans">) => [data.ramadan, ...data.pastRamadans];
const inRamadan = (data: AppData, date: DateKey) => seasons(data).some((r) => ramadanDay(date, r) !== null);

/** Changing the target never rewrites a day that has passed. */
export const quranTargetOn = (data: AppData, date: DateKey) => data.logs[date]?.quranTarget ?? data.quranTarget;

export type Part = { key: "prayers" | "quran" | "fast" | "dhikr" | "habits" | "goals"; label: string; done: number; total: number };

/** Everything that counts towards one day, by kind. Kinds with nothing in them are left out. */
export function daySummary(data: AppData, date: DateKey) {
  const log = data.logs[date] ?? EMPTY_DAY;
  const prayed = PRAYERS.filter((p) => log.prayers[p]).length;
  const habits = habitsOn(data, date);
  const dhikr = dhikrOn(data, date);
  const goals = data.goals.filter((g) => g.date === date);
  const all: Part[] = [
    { key: "prayers", label: "Prayers", done: prayed, total: log.exempt ? prayed : PRAYERS.length },
    { key: "fast", label: "Fast", done: Number(log.fast === "kept"), total: Number(inRamadan(data, date) && !log.exempt) },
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

const ORDER = { high: 0, medium: 1, low: 2 };
/** The open goals of a day: what is due first, then what matters most. */
export function openGoals(goals: Goal[], date: DateKey) {
  const due = (g: Goal) => (g.deadline && g.deadline <= addDays(date, 1) ? g.deadline : "9");
  return goals.filter((g) => g.date === date && !g.done).sort((x, y) => due(x).localeCompare(due(y)) || ORDER[x.priority] - ORDER[y.priority]);
}

/** `count` is for what is reached in steps, on its own page. The others are ticked. */
export type Left = { kind: "goal" | "quran" | "dhikr" | "habit"; id: string; label: string; count?: { done: number; target: number } };
/** What is left of a day apart from the prayers and the fast: the first of each kind, then the second of each, and so on. */
export function leftToday(data: AppData, date: DateKey): Left[] {
  const log = data.logs[date] ?? EMPTY_DAY, target = quranTargetOn(data, date);
  const kinds: Left[][] = [
    openGoals(data.goals, date).map((g) => ({ kind: "goal", id: g.id, label: g.title })),
    log.pages < target ? [{ kind: "quran", id: "quran", label: "Quran", count: { done: log.pages, target } }] : [],
    dhikrOn(data, date).filter((d) => (log.dhikr?.[d.id] ?? 0) < d.target).map((d) => ({ kind: "dhikr", id: d.id, label: d.label, count: { done: log.dhikr?.[d.id] ?? 0, target: d.target } })),
    habitsOn(data, date).filter((h) => !log.habits?.[h.id]).map((h) => ({ kind: "habit", id: h.id, label: h.title })),
  ];
  return kinds.flatMap((items, k) => items.map((item, i) => ({ item, at: i * kinds.length + k }))).sort((x, y) => x.at - y.at).map((x) => x.item);
}

/** Worship only: prayers, Quran, the Ramadan fast, dhikr and sunnah habits. */
export function worshipProgress(data: AppData, date: DateKey) {
  const log = data.logs[date] ?? EMPTY_DAY;
  const base = dayProgress(log, quranTargetOn(data, date), inRamadan(data, date));
  const dhikr = dhikrOn(data, date), sunnah = habitsOn(data, date, "sunnah");
  const done = base.done + dhikr.filter((d) => (log.dhikr?.[d.id] ?? 0) >= d.target).length + sunnah.filter((h) => log.habits?.[h.id]).length;
  const total = base.total + dhikr.length + sunnah.length;
  return { done, total, percent: Math.round((done / total) * 100) };
}

/** One practice over time. `on` is 0 to 1, or null when it did not apply that day. */
export type Track = { id: string; label: string; on: (date: DateKey) => number | null };

export function tracks(data: AppData): { prayers: Track[]; practices: Track[] } {
  const log = (date: DateKey) => data.logs[date] ?? EMPTY_DAY;
  return {
    prayers: PRAYERS.map((p) => ({ id: p, label: p, on: (date) => (log(date).prayers[p] ? 1 : log(date).exempt ? null : 0) })),
    practices: [
      { id: "prayers", label: "Five prayers", on: (date) => { const n = PRAYERS.filter((p) => log(date).prayers[p]).length; return log(date).exempt && n < PRAYERS.length ? null : n / PRAYERS.length; } },
      { id: "quran", label: "Quran", on: (date) => Number(log(date).pages >= quranTargetOn(data, date)) },
      ...data.dhikr.filter((d) => !d.until).map((d) => ({ id: d.id, label: d.label, on: (date: DateKey) => (applies(d, date) ? Number((log(date).dhikr?.[d.id] ?? 0) >= d.target) : null) })),
      ...data.habits.filter((h) => !h.until).map((h) => ({ id: h.id, label: h.title, on: (date: DateKey) => (expected(data, h, date) ? Number(Boolean(log(date).habits?.[h.id])) : null) })),
    ],
  };
}

/**
 * Adds a practice, or changes one that has a past. The old version ends today under a new id
 * and takes its records with it, so past days keep what applied to them.
 */
export function startPractice<T extends Habit | Dhikr>(data: AppData, field: "habits" | "dhikr", next: T, today: DateKey, archiveId: string): Partial<AppData> {
  const list = data[field] as T[];
  const old = list.find((x) => x.id === next.id);
  if (!old) return { [field]: [...list, next] };
  if (old.since >= today) return { [field]: list.map((x) => (x === old ? next : x)) };
  const past = { ...old, id: archiveId, until: old.until && old.until < today ? old.until : today };
  const logs = Object.fromEntries(Object.entries(data.logs).map(([date, log]) => {
    const records = log[field];
    if (date >= today || !records || !(next.id in records)) return [date, log];
    const { [next.id]: value, ...others } = records;
    return [date, { ...log, [field]: { ...others, [archiveId]: value } }];
  }));
  return { [field]: [...list.map((x) => (x === old ? { ...next, since: today } : x)), past], logs };
}

/**
 * The first day that counts: when the person joined, or earlier if they filled in earlier days.
 * Never after today, which flying west across the date line could otherwise cause.
 */
export function trackedFrom(data: AppData, today: DateKey = data.startedOn): DateKey {
  return Object.entries(data.logs).reduce(
    (first, [date, log]) => (date < first && (log.pages > 0 || PRAYERS.some((p) => log.prayers[p])) ? date : first),
    data.startedOn < today ? data.startedOn : today,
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

/** Practices by consistency, best first. Three days are the least that says anything. */
export const ranked = (list: Track[], days: DateKey[], today: DateKey, from: DateKey) =>
  list.map((track) => ({ track, ...consistency(track, days, today, from) }))
    .filter((r): r is typeof r & { rate: number } => r.rate !== null && r.days >= 3)
    .sort((a, b) => b.rate - a.rate);

/**
 * The average day over some days. Today is still being lived, so it is left out once there are
 * enough other days. `days` is empty before tracking began.
 */
export function average(data: AppData, days: DateKey[], today: DateKey) {
  const from = trackedFrom(data, today);
  const recorded = days.filter((d) => d >= from && d <= today);
  const settled = recorded.length > 3 ? recorded.filter((d) => d !== today) : recorded;
  const percent = settled.length ? Math.round(settled.reduce((n, d) => n + daySummary(data, d).percent, 0) / settled.length) : null;
  return { percent, days: settled };
}

/** The same number of days before, or null when tracking had not begun by then. */
export function averageBefore(data: AppData, today: DateKey, length: number): number | null {
  const before = daysUpTo(addDays(today, -length), length);
  return before[0] >= trackedFrom(data, today) ? average(data, before, today).percent : null;
}

export type Insight = { title: string; body: string };

/** Plain observations about the period. Needs at least three days of records. */
export function insights(data: AppData, today: DateKey, length: number): Insight[] {
  const from = trackedFrom(data, today);
  const days = daysUpTo(today, length);
  const { prayers, practices } = tracks(data);
  const rated = (list: Track[], over = days) => ranked(list, over, today, from);
  const pct = (rate: number) => `${Math.round(rate * 100)}%`;
  const found: Insight[] = [];

  const best = rated(practices);
  const strongest = best[0], weakest = best.at(-1);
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
    if (best.length && past.length) {
      const change = Math.round((mean(best) - mean(past)) * 100);
      if (change >= 3) found.push({ title: `Up ${change} points on the ${length} days before`, body: "Your practices are becoming more regular." });
      else if (change <= -3) found.push({ title: "A quieter stretch than before", body: `${-change} points below the previous ${length} days. Today is a good day to begin again.` });
    }
  }
  return found;
}
