import { DHIKR, SUNNAH } from "@/lib/content";
import { addDays, fromKey, type DateKey } from "@/lib/dates";
import { PRAYERS, type DayLog } from "@/lib/progress";
import type { Aim, AppData, Dhikr, Goal, Habit } from "@/lib/types";
import { emptyData } from "./storage";

/** Translates between the app's data and the database tables in supabase/migrations. */

export type Row = Record<string, string | number | boolean | number[] | null>;
/** Parents come before children, so habits exist before their logs. */
export const TABLES = {
  profiles: ["user_id"],
  days: ["user_id", "date"],
  prayer_logs: ["user_id", "date", "prayer"],
  habits: ["id"],
  habit_logs: ["habit_id", "date"],
  goals: ["id"],
  aims: ["id"],
  fasts: ["user_id", "date"],
  ramadan_seasons: ["user_id", "hijri_year"],
} as const;
export type Table = keyof typeof TABLES;
/** What the app reads back. Leaving out the rest makes opening an account much lighter. */
export const COLUMNS: Record<Table, string> = {
  profiles: "display_name,hijri_offset,quran_target,started_on,onboarded_at",
  days: "date,intention,exempt,quran_pages,quran_target,taraweeh",
  prayer_logs: "date,prayer",
  habits: "id,kind,key,name,arabic,target,weekdays,position,since,until",
  habit_logs: "habit_id,date,amount",
  goals: "id,title,planned_date,priority,deadline,completed_at,created_at",
  aims: "id,title,target,current,due,created_at",
  fasts: "date,status",
  ramadan_seasons: "hijri_year,start_date,length",
};
export type Rows = Record<Table, Row[]>;
export type Change = { table: Table; upsert: Row[]; remove: Row[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRESETS = new Set([...DHIKR, ...SUNNAH].map((p) => p.id));

/** The same id for the same item on every device, so suggested practices never double up. */
export function rowId(userId: string, id: string): string {
  if (UUID.test(id)) return id.toLowerCase();
  const text = `${userId}:${id}`;
  const hash = (seed: number) => {
    let h = seed;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x5bd1e995) ^ (h >>> 13);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    return ((h ^ (h >>> 12)) >>> 0).toString(16).padStart(8, "0");
  };
  const hex = [0x811c9dc5, 0x1b873593, 0xcc9e2d51, 0x85ebca6b].map(hash).join("");
  // Version 8 is the UUID version for custom schemes.
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
}

/** The Hijri year that a Ramadan starting around this date belongs to. */
export function hijriYear(start: DateKey): number {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { year: "numeric" }).formatToParts(fromKey(addDays(start, 10)));
  return parseInt(parts.find((p) => p.type === "year")!.value, 10);
}

// Values are kept inside the limits the database enforces, so one odd entry can never block saving.
const whole = (n: number, min: number, max: number) => Math.min(Math.max(Math.round(Number(n) || 0), min), max);
const words = (text: string, max: number) => Array.from(text.toWellFormed().replaceAll("\0", "").trim()).slice(0, max).join("");
const orNull = (date?: string) => (date && /^[12]\d{3}-\d\d-\d\d$/.test(date) ? date : null);

export function toRows(userId: string, data: AppData): Rows {
  const user_id = userId;
  // Items from before the app noted when they were made keep their place in the list.
  const madeAt = (item: Goal | Aim, i: number) => item.createdAt ?? new Date(Date.parse(data.startedOn) + i).toISOString();
  const rows: Rows = {
    profiles: [{
      user_id,
      display_name: words(data.name, 80),
      hijri_offset: whole(data.hijriOffset, -2, 2),
      quran_target: whole(data.quranTarget, 1, 604),
      started_on: data.startedOn,
      onboarded_at: data.onboarded ? `${data.startedOn}T00:00:00+00:00` : null,
    }],
    days: [], prayer_logs: [], habits: [], habit_logs: [], fasts: [],
    goals: data.goals.map((g, i) => ({
      user_id, id: rowId(userId, g.id), title: words(g.title, 300) || "Untitled", planned_date: g.date, priority: g.priority,
      deadline: orNull(g.deadline), completed_at: g.done ? g.doneAt ?? `${g.date}T12:00:00+00:00` : null, created_at: madeAt(g, i),
    })),
    aims: data.aims.map((a, i) => ({
      user_id, id: rowId(userId, a.id), title: words(a.title, 300) || "Untitled", target: whole(a.target, 1, 1_000_000),
      current: whole(a.current, 0, 1_000_000), due: orNull(a.due), created_at: madeAt(a, i),
    })),
    // The one being counted goes last, so it wins when two fall in the same year.
    ramadan_seasons: [...data.pastRamadans, data.ramadan]
      .filter((r) => orNull(r.start))
      .map((r) => ({ user_id, hijri_year: whole(hijriYear(r.start), 1400, 1600), start_date: r.start, length: r.length })),
  };

  const practice = (item: Habit | Dhikr, position: number, own: Row): Row => ({
    user_id, id: rowId(userId, item.id), key: PRESETS.has(item.id) ? item.id : null, position,
    since: item.since, until: item.until ? (item.until < item.since ? item.since : item.until) : null, arabic: null, weekdays: null, target: 1, ...own,
  });
  rows.habits = [
    ...data.habits.map((h, i) => practice(h, i, { kind: h.kind, name: words(h.title, 120) || "Untitled", weekdays: h.days?.length ? h.days : null })),
    ...data.dhikr.map((d, i) => practice(d, i, { kind: "dhikr", name: words(d.label, 120) || "Untitled", arabic: d.arabic ?? null, target: whole(d.target, 1, 100_000) })),
  ];
  const dhikrTarget = new Map(data.dhikr.map((d) => [d.id, whole(d.target, 1, 100_000)]));
  const habitIds = new Set(data.habits.map((h) => h.id));

  for (const [date, log] of Object.entries(data.logs)) {
    const day = {
      intention: words(log.intention ?? "", 500), exempt: Boolean(log.exempt), quran_pages: whole(log.pages, 0, 604),
      quran_target: log.quranTarget ? whole(log.quranTarget, 1, 604) : null, taraweeh: log.taraweeh ?? null,
    };
    if (day.intention || day.exempt || day.quran_pages || day.quran_target || day.taraweeh !== null) rows.days.push({ user_id, date, ...day });
    for (const p of PRAYERS) if (log.prayers[p]) rows.prayer_logs.push({ user_id, date, prayer: p.toLowerCase() });
    const status = log.fast ?? (log.fastIntended ? "intended" : null);
    if (status) rows.fasts.push({ user_id, date, status });
    for (const [id, count] of Object.entries(log.dhikr ?? {}))
      if (count > 0 && dhikrTarget.has(id)) rows.habit_logs.push({ user_id, habit_id: rowId(userId, id), date, amount: whole(count, 0, 1_000_000), target: dhikrTarget.get(id)! });
    for (const [id, done] of Object.entries(log.habits ?? {}))
      if (done && habitIds.has(id)) rows.habit_logs.push({ user_id, habit_id: rowId(userId, id), date, amount: 1, target: 1 });
  }
  return rows;
}

export function fromRows(rows: Rows, today: DateKey): AppData {
  const data = emptyData(today);
  const profile = rows.profiles[0];
  if (profile) {
    data.name = profile.display_name as string;
    data.onboarded = Boolean(profile.onboarded_at);
    data.startedOn = (profile.started_on as string) ?? today;
    data.quranTarget = profile.quran_target as number;
    data.hijriOffset = profile.hijri_offset as number;
  }
  const known = [...rows.ramadan_seasons].sort((a, b) => Number(a.hijri_year) - Number(b.hijri_year))
    .map((r) => ({ start: r.start_date as string, length: r.length as 29 | 30 }));
  const latest = known.pop();
  if (latest) { data.ramadan = latest; data.pastRamadans = known; }

  const byAge = (list: Row[]) => [...list].sort((a, b) => Date.parse(String(a.created_at)) - Date.parse(String(b.created_at)));
  data.goals = byAge(rows.goals).map((r) => ({
    id: r.id, title: r.title, date: r.planned_date, priority: r.priority, done: Boolean(r.completed_at), createdAt: r.created_at,
    ...(r.deadline && { deadline: r.deadline }), ...(r.completed_at && { doneAt: r.completed_at }),
  }) as Goal);
  data.aims = byAge(rows.aims).map((r) => ({ id: r.id, title: r.title, target: r.target, current: r.current, createdAt: r.created_at, ...(r.due && { due: r.due }) }) as Aim);

  const practices = new Map<string, { id: string; dhikr: boolean }>();
  for (const r of [...rows.habits].sort((a, b) => Number(a.position) - Number(b.position))) {
    const id = (r.key ?? r.id) as string;
    const lasting = { id, since: r.since as string, ...(r.until && { until: r.until as string }) };
    practices.set(r.id as string, { id, dhikr: r.kind === "dhikr" });
    if (r.kind === "dhikr") data.dhikr.push({ ...lasting, label: r.name as string, target: r.target as number, ...(r.arabic && { arabic: r.arabic as string }) });
    else data.habits.push({ ...lasting, title: r.name as string, kind: r.kind as Habit["kind"], ...(r.weekdays && { days: r.weekdays as number[] }) });
  }

  const log = (r: Row): DayLog => (data.logs[r.date as string] ??= { prayers: {}, pages: 0 });
  for (const r of rows.days) {
    const day = log(r);
    day.pages = r.quran_pages as number;
    if (r.intention) day.intention = r.intention as string;
    if (r.exempt) day.exempt = true;
    if (r.quran_target) day.quranTarget = r.quran_target as number;
    if (r.taraweeh !== null) day.taraweeh = r.taraweeh as boolean;
  }
  for (const r of rows.prayer_logs) {
    const prayer = PRAYERS.find((p) => p.toLowerCase() === r.prayer);
    if (prayer) log(r).prayers[prayer] = true;
  }
  for (const r of rows.fasts) {
    if (r.status === "intended") log(r).fastIntended = true;
    else log(r).fast = r.status as "kept" | "missed";
  }
  for (const r of rows.habit_logs) {
    const p = practices.get(r.habit_id as string);
    if (!p) continue;
    if (p.dhikr) (log(r).dhikr ??= {})[p.id] = r.amount as number;
    else (log(r).habits ??= {})[p.id] = Number(r.amount) > 0;
  }
  return data;
}

/** A day with nothing on it. It is the same as having no row. */
const BLANK_DAY: Row = { intention: "", exempt: false, quran_pages: 0, quran_target: null, taraweeh: null };

/**
 * Only the fields that changed, so that two devices can each change something about the
 * same day. A row is never deleted here, because another device may have written to it.
 */
function dayChanges(before: Row[], after: Row[]): Row[] {
  const old = new Map(before.map((r) => [r.date, r])), now = new Map(after.map((r) => [r.date, r]));
  const { user_id } = before[0] ?? after[0] ?? {};
  return [...new Set([...old.keys(), ...now.keys()])].flatMap((date) => {
    const a = old.get(date) ?? BLANK_DAY, b = now.get(date) ?? BLANK_DAY;
    const fields = Object.keys(BLANK_DAY).filter((k) => a[k] !== b[k]);
    return fields.length ? [{ user_id, date, ...Object.fromEntries(fields.map((k) => [k, b[k]])) }] : [];
  });
}

/** The smallest set of writes that turns `before` into `after`. */
export function changes(before: Rows, after: Rows): Change[] {
  return (Object.keys(TABLES) as Table[]).flatMap((table): Change[] => {
    if (table === "days") {
      const upsert = dayChanges(before.days, after.days);
      return upsert.length ? [{ table, upsert, remove: [] }] : [];
    }
    const keyOf = (r: Row) => TABLES[table].map((k) => r[k]).join("|");
    const old = new Map(before[table].map((r) => [keyOf(r), r]));
    const now = new Map(after[table].map((r) => [keyOf(r), r]));
    // A dhikr count keeps the target of the day it was made, so a new target alone changes nothing.
    const differs = (a: Row, b: Row) => Object.keys(b).some((k) => !(table === "habit_logs" && k === "target") && JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    const upsert = [...now].filter(([k, r]) => !old.has(k) || differs(old.get(k)!, r)).map(([, r]) => r);
    const remove = table === "profiles" ? [] : [...old].filter(([k]) => !now.has(k)).map(([, r]) => r);
    return upsert.length || remove.length ? [{ table, upsert, remove }] : [];
  });
}

/** One day from both: everything done in either counts, and the account's own words stay. */
function joinDay(a: DayLog, b: DayLog): DayLog {
  const most = (x: Record<string, number> = {}, y: Record<string, number> = {}) =>
    Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, Math.max(x[k] ?? 0, y[k] ?? 0)]));
  const either = <T extends object>(x: T | undefined, y: T | undefined) =>
    ({ ...y, ...Object.fromEntries(Object.entries(x ?? {}).filter(([, done]) => done)) }) as T;
  return {
    ...b, ...a,
    prayers: either(a.prayers, b.prayers),
    pages: Math.max(a.pages, b.pages),
    dhikr: most(a.dhikr, b.dhikr),
    habits: either(a.habits, b.habits),
    intention: a.intention || b.intention,
    fast: a.fast ?? b.fast,
    fastIntended: a.fastIntended || b.fastIntended,
    taraweeh: a.taraweeh ?? b.taraweeh,
    exempt: a.exempt || b.exempt,
  };
}

/** Adds entries made in this browser to an account, without losing any from either. */
export function combine(account: AppData, browser: AppData): AppData {
  const join = <T extends { id: string }>(a: T[], b: T[]) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))];
  /** A practice kept in both applies from the earlier start, and only ends if both ended. */
  const lasting = <T extends Habit | Dhikr>(a: T[], b: T[]) => join(a, b).map((x) => {
    const other = b.find((y) => y.id === x.id);
    if (!other || other === x) return x;
    const until = x.until && other.until ? (x.until > other.until ? x.until : other.until) : undefined;
    return { ...x, since: x.since < other.since ? x.since : other.since, until };
  });
  const logs = { ...account.logs };
  for (const [date, log] of Object.entries(browser.logs)) {
    const judged = { ...log, quranTarget: log.quranTarget ?? browser.quranTarget };
    logs[date] = logs[date] ? joinDay({ ...logs[date], quranTarget: logs[date].quranTarget ?? account.quranTarget }, judged) : judged;
  }
  return {
    ...account,
    name: account.name || browser.name,
    startedOn: account.startedOn < browser.startedOn ? account.startedOn : browser.startedOn,
    logs,
    goals: join(account.goals, browser.goals),
    aims: join(account.aims, browser.aims),
    habits: lasting(account.habits, browser.habits),
    dhikr: lasting(account.dhikr, browser.dhikr),
  };
}
