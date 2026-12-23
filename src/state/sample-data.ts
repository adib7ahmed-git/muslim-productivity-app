import { DHIKR, SUNNAH } from "@/lib/content";
import { addDays, daysBetween, weekday, type DateKey } from "@/lib/dates";
import { PRAYERS, ramadanDay, type DayLog } from "@/lib/progress";
import type { AppData } from "@/lib/types";
import { emptyData } from "./storage";

const RAMADAN = { start: "2027-02-08", length: 30 } as const;

/** The "during Ramadan" sample pretends that today is day 12. */
export const PREVIEW_RAMADAN_DAY = addDays(RAMADAN.start, 11);

const HISTORY = 70;

/** The same believable history each time: `roll` is 0 to 1, fixed by day and item. */
const roll = (day: number, item: number) => {
  const x = Math.sin(day * 127.1 + item * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function sampleData(today: DateKey, inRamadan: boolean): AppData {
  const since = addDays(today, -HISTORY);
  const quranTarget = inRamadan ? 20 : 4;
  const dhikr = DHIKR.slice(0, 4).map(({ id, label, arabic, target }) => ({ id, label, arabic, target, since }));
  const habits: AppData["habits"] = [
    ...SUNNAH.slice(1).map(({ id, title }) => ({ id, title, kind: "sunnah" as const, since })),
    { id: "walk", title: "Walk for 20 minutes", kind: "personal", since },
    { id: "study", title: "Study Arabic", kind: "personal", days: [1, 3, 5], since },
  ];

  const logs: Record<DateKey, DayLog> = {};
  for (let i = 0; i < HISTORY; i++) {
    const date = addDays(since, i);
    const ease = 0.12 * (i / HISTORY); // Habits settle in over time.
    const chance = (item: number, odds: number) => roll(i, item) < odds + ease;
    const odds = [0.66, 0.88, 0.8, 0.92, 0.84];
    const log: DayLog = {
      prayers: Object.fromEntries(PRAYERS.map((p, n) => [p, chance(n, odds[n])])),
      pages: chance(6, 0.7) ? quranTarget + Math.floor(roll(i, 7) * 3) : Math.floor(roll(i, 7) * quranTarget),
      dhikr: Object.fromEntries(dhikr.map((d, n) => [d.id, chance(10 + Math.min(n, 1), 0.6) ? d.target : 0])),
      habits: Object.fromEntries(habits.map((h, n) => [h.id, chance(20 + n, [0.35, 0.7, 0.5, 0.6][n])])),
    };
    const day = ramadanDay(date, RAMADAN);
    if (day) Object.assign(log, { fast: day === 6 ? "missed" : "kept", taraweeh: ![3, 6, 9].includes(day) });
    else if ([1, 4].includes(weekday(date)) && chance(30, 0.35)) log.fast = "kept";
    logs[date] = log;
  }
  logs[today] = {
    prayers: { Fajr: true, Dhuhr: true },
    pages: inRamadan ? 8 : 2,
    intention: "Be patient, and finish what I start.",
    dhikr: { bihamdihi: 40 },
    habits: { duha: true },
  };

  const yesterday = addDays(today, -1);
  return {
    ...emptyData(today),
    ramadan: inRamadan ? RAMADAN : emptyData(today).ramadan,
    name: "Yusuf",
    onboarded: true,
    startedOn: since,
    logs,
    quranTarget,
    dhikr,
    habits,
    aims: [
      { id: "a1", title: "Read 12 books", target: 12, current: 5 },
      { id: "a2", title: "Memorise Surah al-Mulk", target: 30, current: 11 },
    ],
    goals: [
      { id: "g1", title: "Finish the project proposal", date: today, priority: "high", deadline: addDays(today, 1), done: false },
      { id: "g2", title: "Call my parents", date: today, priority: "medium", done: true },
      { id: "g3", title: "Reply to the scholarship email", date: today, priority: "low", done: false },
      { id: "g4", title: "Plan the week's meals", date: yesterday, priority: "medium", done: true },
      { id: "g5", title: "Book the dentist", date: yesterday, priority: "low", done: false },
      ...Array.from({ length: daysBetween(since, yesterday) }, (_, i) => ({
        id: `h${i}`, title: "Deep work before noon", date: addDays(since, i), priority: "medium" as const, done: roll(i, 40) < 0.72,
      })),
    ],
  };
}
