import { DHIKR, SUNNAH } from "./content";
import { addDays, daysUpTo, formatDate, type DateKey } from "./dates";
import type { Fact, Note, Step } from "./note";
import { clock, duration, type Next } from "./prayer-times";
import { EMPTY_DAY, PRAYERS, type Prayer } from "./progress";
import { average, averageBefore, daySummary, quranTargetOn, ranked, streak, trackedFrom, tracks, type Track } from "./tracking";
import type { AppData, Goal } from "./types";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

/** The opening paragraph, as sentences of plain and emphasised words. */
export type Words = { text: string; strong?: boolean };
const b = (text: string): Words => ({ text, strong: true });
const t = (text: string): Words => ({ text });
const spread = (items: Words[][]): Words[] => items.flatMap((x, i) => [...(i === 0 ? [] : [t(i === items.length - 1 ? " and " : ", ")]), ...x]);

const ORDER = { high: 0, medium: 1, low: 2 };
/** The open goal to begin with: what is due first, then what matters most. */
export function firstGoal(goals: Goal[], date: DateKey): Goal | undefined {
  const due = (g: Goal) => (g.deadline && g.deadline <= addDays(date, 1) ? g.deadline : "9");
  return goals.filter((g) => g.date === date && !g.done)
    .sort((x, y) => due(x).localeCompare(due(y)) || ORDER[x.priority] - ORDER[y.priority])[0];
}

export function opening(data: AppData, today: DateKey, next: Next | null, timeZone?: string): Words[][] {
  const log = data.logs[today] ?? EMPTY_DAY;
  const { parts, done, total } = daySummary(data, today);
  const part = (key: string) => parts.find((p) => p.key === key);
  const said: Words[][] = [];

  if (next) {
    const at = clock(next.at, timeZone!);
    said.push(next.minutes > 180 ? [b(next.prayer), t(" is at "), b(at), t(".")] : [b(next.prayer), t(" is in "), b(duration(next.minutes)), t(`, at ${at}.`)]);
  }

  const target = quranTargetOn(data, today), goals = part("goals"), practices = [part("dhikr"), part("habits")].filter((p) => p !== undefined);
  const small = { done: practices.reduce((n, p) => n + p.done, 0), total: practices.reduce((n, p) => n + p.total, 0) };
  if (total > 0 && done === total) {
    said.push([t("Everything you set out to do today is "), b("done, alhamdulillah"), t(".")]);
  } else if (done === 0 && log.pages === 0) {
    const ahead = [
      ...(log.exempt ? [] : [[b("five prayers")]]),
      [b(plural(target, "page")), t(" of Quran")],
      ...(small.total ? [[b(plural(small.total, "small practice"))]] : []),
      ...(goals ? [[b(plural(goals.total, "goal"))]] : []),
    ];
    said.push([t("The day is open: "), ...spread(ahead), t(".")]);
  } else {
    const prayed = PRAYERS.filter((p) => log.prayers[p]);
    const so = [
      ...(prayed.length ? [[t("prayed "), b(prayed.length === PRAYERS.length ? "all five prayers" : list([...prayed]))]] : []),
      ...(log.pages ? [[t("read "), b(log.pages >= target ? plural(log.pages, "page") : `${log.pages} of ${plural(target, "page")}`)]] : []),
      ...(small.done ? [[t("kept "), b(`${small.done} of ${plural(small.total, "small practice")}`)]] : []),
      ...(goals?.done ? [[t("finished "), b(`${goals.done} of ${plural(goals.total, "goal")}`)]] : []),
    ];
    if (so.length) said.push([t("So far you have "), ...spread(so), t(".")]);
  }

  const first = firstGoal(data.goals, today);
  if (first && (first.priority === "high" || (first.deadline && first.deadline <= addDays(today, 1)))) {
    const { deadline } = first;
    const why = !deadline || deadline > addDays(today, 1) ? " matters most today." : deadline === today ? " is due today." : deadline > today ? " is due tomorrow." : ` was due ${formatDate(deadline, { day: "numeric", month: "long" })}.`;
    said.push([b(first.title), t(why)]);
  }
  return said;
}

const WEEK = 7;
const STREAKS = [3, 7, 14, 21, 30, 40, 50, 60, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000];
const PAGES = [50, 100, 200, 300, 604, 1208, 1812, 2416, 3020];

export type Briefing = { note: Note; facts: Fact[] } | { waiting: number };

/** What the past week says, in facts and in words. Only counts what was recorded. */
export function briefing(data: AppData, today: DateKey): Briefing {
  const from = trackedFrom(data, today), days = daysUpTo(today, WEEK);
  const lived = days.filter((d) => d >= from && d < today);
  if (lived.length < 3) return { waiting: 3 - lived.length };

  const facts: Fact[] = [];
  const fact = (text: string) => {
    const known = facts.find((f) => f.text === text);
    if (known) return known.id;
    facts.push({ id: `f${facts.length + 1}`, text });
    return facts.at(-1)!.id;
  };
  const { prayers, practices } = tracks(data);
  const short = (label: string) => (label.length > 80 ? `${label.slice(0, 79)}…` : label);

  // The week as a whole.
  const { percent, days: settled } = average(data, days, today), mean = percent ?? 0;
  const before = averageBefore(data, today, WEEK), change = before === null ? null : mean - before;
  const week = fact(`Average day: ${mean}% over ${plural(settled.length, "day")}${before === null ? "" : `, ${change === 0 ? "the same as" : change! > 0 ? "up from" : "down from"} ${before}% the week before`}`);

  // Each prayer and practice. The combined prayer row would only repeat the prayers.
  const byDay = (r: { track: Track; complete: number; days: number }, word: string) => fact(`${short(r.track.label)}: ${word} on ${r.complete} of ${plural(r.days, "day")}`);
  const settledDays = days.filter((d) => d < today);
  const rows = [
    ...ranked(prayers, settledDays, today, from).map((r) => ({ ...r, prayer: true, id: byDay(r, "recorded") })),
    ...ranked(practices.filter((p) => p.id !== "prayers"), settledDays, today, from)
      .slice(0, 14).map((r) => ({ ...r, prayer: false, id: byDay(r, r.track.id === "quran" ? "target reached" : "done") })),
  ].sort((x, y) => y.rate - x.rate || Number(x.prayer) - Number(y.prayer));

  // Nothing in this week: no comparison, only a way back in.
  if (rows.every((r) => r.rate === 0) && settled.every((d) => daySummary(data, d).done === 0)) {
    const id = fact(`Nothing recorded in the last ${lived.length} days`);
    return {
      facts, note: {
        summary: { text: "It has been quiet here. Today is a good day to begin again.", facts: [id] },
        step: { text: "Start with one thing: read a single page today.", facts: [id], goal: "Read one page of Quran" },
      },
    };
  }

  const pages = settledDays.filter((d) => d >= from).map((d) => data.logs[d]?.pages ?? 0);
  const readOn = pages.filter(Boolean).sort((x, y) => x - y);
  const typical = readOn.length >= 3 ? readOn[Math.floor((readOn.length - 1) / 2)] : null;
  if (readOn.length) fact(`Quran: ${plural(pages.reduce((x, y) => x + y, 0), "page")} read in ${plural(pages.length, "day")}, with a daily target of ${data.quranTarget}`);
  const planned = data.goals.filter((g) => g.date >= lived[0] && g.date < today);
  if (planned.length) fact(`Daily goals: ${planned.filter((g) => g.done).length} of ${planned.length} finished`);

  const milestone = findMilestone(data, today, from, [practices[0], ...prayers, ...practices.slice(1)]);
  const best = rows[0], open = rows.filter((r) => r.rate < 0.8).reverse();
  const weakest = open[0];
  const steady = best && best.rate >= 0.8 && (!weakest || best.rate > weakest.rate) ? best : null;

  const note: Note = {
    summary: {
      text: change !== null && change >= 3 ? "This week is building on the last one."
        : change !== null && change <= -3 ? "A quieter week than the one before. Every day is a new start."
        : mean >= 80 ? "A strong and steady week."
        : change !== null ? "A week much like the last one. Consistency is its own kind of progress."
        : "Your first days are on record, and a pattern is beginning to show.",
      facts: [week],
    },
  };
  if (milestone) note.celebrate = { text: milestone.text, facts: [fact(milestone.fact)] };
  else if (steady) note.celebrate = { text: `${short(steady.track.label)} is your steadiest practice right now.`, facts: [steady.id] };
  if (weakest) note.attention = { text: `${short(weakest.track.label)} has the most room to grow.`, facts: [weakest.id] };

  // The step is for something that is still open today.
  const step = open.filter((r) => r.track.on(today) !== null && r.track.on(today)! < 1)
    .map((r): Step => {
      const label = r.track.label, anchor = rows.find((x) => x.prayer && x.rate >= 0.7 && x !== r)?.track.id as Prayer | undefined;
      if (r.prayer) {
        return label === "Fajr"
          ? { text: "Make tomorrow's Fajr easier tonight: set the alarm early and put the phone out of reach.", facts: [r.id], goal: "Prepare tonight for Fajr" }
          : { text: `Decide now where you will be when ${label} comes in.`, facts: [r.id], goal: `Plan today around ${label}` };
      }
      if (r.track.id === "quran") {
        if (typical !== null && typical < data.quranTarget) {
          return { text: `A daily target of ${plural(typical, "page")} fits how you read now. You can raise it later.`, facts: [fact(`Quran: ${plural(typical, "page")} on a typical day of reading`), r.id], pages: typical };
        }
        return { text: anchor ? `Read one page straight after ${anchor}, which you rarely miss.` : "One page is enough to keep the thread.", facts: [r.id, ...rows.filter((x) => x.track.id === anchor).map((x) => x.id)], goal: anchor ? `Read one page after ${anchor}` : "Read one page of Quran" };
      }
      // A suggested prayer or dhikr has its own time, so it is never tied to another prayer.
      const own = ![...SUNNAH, ...DHIKR].some((p) => p.id === r.track.id);
      return own && anchor
        ? { text: `Tie it to something you already do: ${short(label)}, straight after ${anchor}.`, facts: [r.id, rows.find((x) => x.track.id === anchor)!.id], goal: short(`${label} after ${anchor}`) }
        : { text: `Choose the moment for ${short(label)} now, before the day fills up.`, facts: [r.id], goal: short(`Make time for ${label}`) };
    })[0];
  if (step) note.step = step;
  return { note, facts };
}

/** Something reached today, or a run of days that has just come to a round number. */
function findMilestone(data: AppData, today: DateKey, from: DateKey, all: Track[]): { text: string; fact: string } | null {
  let total = 0;
  for (const [date, log] of Object.entries(data.logs)) if (date < today) total += log.pages;
  const now = total + (data.logs[today]?.pages ?? 0), reached = PAGES.filter((n) => total < n && now >= n).at(-1);
  if (reached) return { text: reached % 604 === 0 ? `You have now read as many pages as ${reached === 604 ? "a whole mushaf" : `${reached / 604} whole mushafs`}, alhamdulillah.` : `You passed ${reached} pages of Quran today, alhamdulillah.`, fact: `Quran: ${now} pages recorded since you began` };
  const runs = all.map((track) => ({ track, ...streak(track, today, from) })).filter((r) => STREAKS.includes(r.current)).sort((x, y) => y.current - x.current);
  const run = runs[0];
  return run ? { text: `${run.current} days in a row: ${run.track.id === "prayers" ? "all five prayers" : run.track.label}. Alhamdulillah.`, fact: `${run.track.label}: ${run.current} days in a row, best ${run.best}` } : null;
}
