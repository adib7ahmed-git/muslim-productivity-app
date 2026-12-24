import { describe, expect, it } from "vitest";
import { sampleData } from "@/state/sample-data";
import { emptyData } from "@/state/storage";
import { briefing, firstGoal, opening } from "./briefing";
import { REFLECTIONS, reflectionFor } from "./content";
import { addDays } from "./dates";
import { checkNote, readFacts, type Fact } from "./note";
import type { DayLog } from "./progress";
import type { AppData } from "./types";

const today = "2026-12-23";
const all = { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true };
const back = (n: number) => addDays(today, -n);
const base = (change: Partial<AppData> = {}): AppData => ({ ...emptyData(today), quranTarget: 2, ramadan: { start: "2027-02-08", length: 30 }, ...change });
/** `length` days before today, each made by `make`. */
const lived = (length: number, make: (ago: number) => DayLog, change: Partial<AppData> = {}) =>
  base({ startedOn: back(length), logs: Object.fromEntries(Array.from({ length }, (_, i) => [back(i + 1), make(i + 1)])), ...change });
const note = (d: AppData) => { const b = briefing(d, today); if (!("note" in b)) throw new Error("not ready"); return b; };
const says = (d: AppData) => opening(d, today, null).map((s) => s.map((w) => w.text).join("")).join(" ");

describe("insights", () => {
  it("wait for three full days, and say how many are left", () => {
    expect(briefing(base(), today)).toEqual({ waiting: 3 });
    expect(briefing(base({ startedOn: back(2) }), today)).toEqual({ waiting: 1 });
  });
  it("count only what was recorded, and leave the unfinished day out", () => {
    const d = lived(4, (ago) => ({ prayers: { ...all, Fajr: ago > 3 }, pages: 2 }));
    const { note: n, facts } = note(d);
    expect(facts.map((f) => f.text)).toContain("Fajr: recorded on 1 of 4 days");
    expect(facts.map((f) => f.text)).toContain("Quran: 8 pages read in 4 days, with a daily target of 2");
    expect(n.attention?.text).toBe("Fajr has the most room to grow.");
    expect(n.step?.goal).toBe("Prepare tonight for Fajr");
    // Five of six on three days and all of the fourth: (83 + 83 + 83 + 100) / 4.
    expect(facts[0].text).toBe("Average day: 87% over 4 days");
  });
  it("never count an exempt day against anyone", () => {
    const { facts, note: n } = note(lived(6, (ago) => (ago < 4 ? { prayers: {}, pages: 2, exempt: true } : { prayers: all, pages: 2 })));
    expect(facts.map((f) => f.text)).toContain("Fajr: recorded on 3 of 3 days");
    expect(facts.map((f) => f.text).join()).not.toMatch(/exempt/i);
    expect(n.attention).toBeUndefined();
  });
  it("suggest a Quran target from the pages really read", () => {
    const d = lived(6, (ago) => ({ prayers: all, pages: ago % 2 ? 3 : 4 }), { quranTarget: 10 });
    expect(note(d).note.step).toMatchObject({ pages: 3 });
  });
  it("leave out a step for something already done today", () => {
    const d = lived(4, () => ({ prayers: { ...all, Fajr: false }, pages: 2 }));
    d.logs[today] = { prayers: { Fajr: true }, pages: 0 };
    expect(note(d).note.step).toBeUndefined();
  });
  it("celebrate a run of days only when it is reached, and pages only on the day itself", () => {
    const steady = lived(7, () => ({ prayers: all, pages: 2 }));
    expect(note(steady).note.celebrate?.text).toBe("7 days in a row: all five prayers. Alhamdulillah.");
    expect(note(lived(8, () => ({ prayers: all, pages: 2 }))).note.celebrate?.text).toMatch(/steadiest/);
    const reader = lived(5, () => ({ prayers: {}, pages: 9 }));
    reader.logs[today] = { prayers: {}, pages: 5 };
    expect(note(reader).note.celebrate?.text).toBe("You passed 50 pages of Quran today, alhamdulillah.");
  });
  it("welcome someone back after an empty week, without comparing", () => {
    const d = lived(20, (ago) => (ago > 10 ? { prayers: all, pages: 2 } : { prayers: {}, pages: 0 }));
    const { facts, note: n } = note(d);
    expect(n.summary.facts.map((id) => facts.find((f) => f.id === id)?.text)).toEqual(["Nothing recorded in the last 6 days"]);
    expect(n.attention).toBeUndefined();
    expect(n.step?.goal).toBe("Read one page of Quran");
  });
  it("rest every line on a fact, for every sample day", () => {
    for (const ramadan of [false, true]) for (let i = 0; i < 30; i++) {
      const day = addDays("2027-02-19", i % 7), { note: n, facts } = briefing(sampleData(day, ramadan), day) as { note: object; facts: Fact[] };
      expect(readFacts(facts)).toEqual(facts);
      for (const line of Object.values(n)) for (const id of line.facts) expect(facts.some((f) => f.id === id)).toBe(true);
    }
  });
});

describe("a note by Claude", () => {
  const facts = [{ id: "f1", text: "Average day: 64% over 6 days" }, { id: "f2", text: "Fajr: recorded on 3 of 6 days" }];
  const good = { summary: { text: "An average day came to 64%.", facts: ["f1"] }, celebrate: null, attention: { text: "Fajr was recorded on 3 of 6 days.", facts: ["f2"] }, step: { text: "Prepare tonight.", facts: ["f2"], goal: "Set an alarm for Fajr" } };
  it("is taken when every line rests on its facts", () => {
    expect(checkNote(good, facts)).toEqual({ summary: good.summary, attention: good.attention, step: good.step });
  });
  it.each([
    ["an invented number", { ...good, summary: { text: "You reached 80%.", facts: ["f1"] } }],
    ["a number from another fact", { ...good, attention: { text: "Fajr came to 64%.", facts: ["f2"] } }],
    ["a fact that does not exist", { ...good, summary: { text: "A steady week.", facts: ["f9"] } }],
    ["no fact at all", { ...good, summary: { text: "A steady week.", facts: [] } }],
    ["a religious claim", { ...good, attention: { text: "The Prophet never missed it.", facts: ["f2"] } }],
    ["a claim in the goal", { ...good, step: { ...good.step, goal: "Avoid a sin" } }],
    ["an answer of another shape", { summary: "A good week" }],
    ["nothing", null],
  ])("is refused with %s", (_, value) => expect(checkNote(value, facts)).toBeNull());
  it("lets a practice keep its own name", () => {
    const named = [{ id: "f1", text: "Memorise Surah al-Mulk: done on 2 of 5 days" }];
    expect(checkNote({ summary: { text: "Memorise Surah al-Mulk has begun.", facts: ["f1"] } }, named)).not.toBeNull();
  });
  it("is only asked for with facts of the right kind", () => {
    expect(readFacts([{ id: "f1", text: "x".repeat(201) }])).toBeNull();
    expect(readFacts([{ id: "f1", text: "a" }, { id: "f1", text: "b" }])).toBeNull();
    expect(readFacts([{ id: "ignore", text: "a" }])).toBeNull();
    expect(readFacts([])).toBeNull();
  });
});

describe("the opening", () => {
  it("describes a new day, a day under way and a finished one", () => {
    expect(says(base())).toBe("The day is open: five prayers and 2 pages of Quran.");
    const goals = [{ id: "g", title: "Call home", date: today, priority: "high" as const, done: false }];
    expect(says(base({ goals, logs: { [today]: { prayers: { Fajr: true, Dhuhr: true }, pages: 1 } } }))).toBe("So far you have prayed Fajr and Dhuhr and read 1 of 2 pages. Call home matters most today.");
    expect(says(base({ logs: { [today]: { prayers: all, pages: 2 } } }))).toBe("Everything you set out to do today is done, alhamdulillah.");
  });
  it("expects no prayers on an exempt day", () => {
    expect(says(base({ logs: { [today]: { prayers: {}, pages: 0, exempt: true } } }))).toBe("The day is open: 2 pages of Quran.");
  });
  it("puts what is due before what is important", () => {
    const g = (id: string, priority: "high" | "low", deadline?: string) => ({ id, title: id, date: today, priority, deadline, done: false });
    expect(firstGoal([g("big", "high"), g("due", "low", today)], today)?.id).toBe("due");
    expect(firstGoal([g("far", "low", "2027-05-01"), g("big", "high")], today)?.id).toBe("big");
  });
});

describe("reflections", () => {
  it("change every day and link their source", () => {
    expect(reflectionFor(3)).not.toBe(reflectionFor(4));
    expect(reflectionFor(-1)).toBe(REFLECTIONS.at(-1));
    for (const r of REFLECTIONS) expect(r.source.url).toMatch(/^https:\/\/(sunnah\.com\/(bukhari|muslim):\d+|quran\.com\/\d+\/\d+(-\d+)?\?translations=20)$/);
  });
});
