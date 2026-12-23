import { describe, expect, it } from "vitest";
import { sampleData } from "@/state/sample-data";
import { emptyData } from "@/state/storage";
import { addDays, daysUpTo } from "./dates";
import { fastKind, fastTotals, nextSuggested } from "./fasting";
import { consistency, daySummary, insights, streak, trackedFrom, tracks, worshipProgress, type Track } from "./tracking";
import type { AppData } from "./types";

const today = "2026-12-23"; // A Wednesday.
const all = { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true };
const data = (change: Partial<AppData> = {}): AppData => ({ ...emptyData(today), quranTarget: 2, ...change });

describe("daySummary", () => {
  it("starts with five prayers and the Quran", () => {
    expect(daySummary(data(), today)).toMatchObject({ done: 0, total: 6, percent: 0 });
  });
  it("adds dhikr, scheduled habits and that day's goals", () => {
    const d = data({
      logs: { [today]: { prayers: all, pages: 2, dhikr: { a: 33 }, habits: { h: true } } },
      dhikr: [{ id: "a", label: "A", target: 33, since: today }],
      habits: [{ id: "h", title: "H", kind: "sunnah", since: today }, { id: "fri", title: "F", kind: "personal", days: [5], since: today }],
      goals: [{ id: "g", title: "G", date: today, priority: "low", done: false }],
    });
    expect(daySummary(d, today)).toMatchObject({ done: 8, total: 9 });
    expect(worshipProgress(d, today)).toEqual({ done: 8, total: 8, percent: 100 });
  });
  it("leaves prayers out on an exempt day", () => {
    expect(daySummary(data({ logs: { [today]: { prayers: {}, pages: 2, exempt: true } } }), today).percent).toBe(100);
  });
  it("keeps past days as they were after a habit is removed", () => {
    const d = data({ habits: [{ id: "h", title: "H", kind: "personal", since: addDays(today, -5), until: today }] });
    expect(daySummary(d, addDays(today, -1)).total).toBe(7);
    expect(daySummary(d, today).total).toBe(6);
  });
});

describe("consistency and streaks", () => {
  const from = addDays(today, -4);
  const track = (values: (number | null)[]): Track => ({ id: "t", label: "T", on: (d) => values[daysUpTo(today, 5).indexOf(d)] });
  it("does not let an unfinished today end a streak", () => {
    expect(streak(track([0, 1, 1, 1, 0]), today, from)).toEqual({ current: 3, best: 3 });
    expect(consistency(track([0, 1, 1, 1, 0]), daysUpTo(today, 5), today, from)).toEqual({ complete: 3, days: 4, rate: 0.75 });
  });
  it("skips days that do not apply", () => {
    expect(streak(track([1, null, 1, null, 1]), today, from)).toEqual({ current: 3, best: 3 });
  });
  it("starts again after a missed day and remembers the best", () => {
    expect(streak(track([1, 1, 0, 1, 1]), today, from)).toEqual({ current: 2, best: 2 });
  });
  it("counts from earlier days once they are filled in, but not from a voluntary fast", () => {
    expect(trackedFrom(data({ logs: { "2026-12-20": { prayers: all, pages: 0 }, "2026-11-02": { prayers: {}, pages: 0, fast: "kept" } } }))).toBe("2026-12-20");
  });
});

describe("insights", () => {
  it("says nothing before there is enough to go on", () => expect(insights(data(), today, 7)).toEqual([]));
  it("finds something in the sample history", () => expect(insights(sampleData(today, false), today, 30).length).toBeGreaterThan(1));
  it("offers every practice as a track", () => expect(tracks(sampleData(today, false)).practices).toHaveLength(10));
});

describe("fasting days", () => {
  const d = data();
  it("knows Ramadan, Eid and the suggested days", () => {
    expect(fastKind("2027-02-08", d)).toBe("ramadan");
    expect(fastKind("2027-03-10", d)).toBe("eid");
    expect(fastKind("2026-12-24", d)).toBe("white"); // 15 Rajab, also a Thursday.
    expect(fastKind("2026-12-28", d)).toBe("mon-thu");
    expect(fastKind("2026-12-29", d)).toBe("other");
  });
  it("follows the person's own Ramadan dates over the calculated ones", () => {
    const later = data({ ramadan: { start: "2027-02-09", length: 29 } });
    expect(fastKind("2027-02-08", later)).toBe("mon-thu");
    expect(fastKind("2027-03-10", later)).toBe("eid");
  });
  it("never suggests Eid al-Adha or the days of Tashriq", () => {
    // 10 Dhu al-Hijjah 1448 is calculated as 16 May 2027.
    expect(fastKind("2027-05-16", d)).toBe("eid");
    expect(["2027-05-17", "2027-05-18", "2027-05-19"].map((x) => fastKind(x, d))).toEqual(["tashriq", "tashriq", "tashriq"]);
    expect(nextSuggested("2027-05-15", d, 1)[0].date).toBe("2027-05-20");
  });
  it("counts voluntary and Ramadan fasts apart", () => {
    const kept = { prayers: {}, pages: 0, fast: "kept" } as const;
    const logs = { "2027-01-04": kept, "2027-01-20": kept, "2027-02-08": kept };
    expect(fastTotals(data({ logs }), "2027-02-10")).toMatchObject({ year: 2, month: 0, ramadan: 1, monThu: 1 });
  });
});
