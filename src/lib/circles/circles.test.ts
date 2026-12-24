import { describe, expect, it } from "vitest";
import { canRecord, done, forToday, isOpen, lastWeek, milestones, percent, planned, stage } from "./progress";
import type { Challenge, CheckIn, Post } from "./types";
import { ago, deed, preview, rhythm } from "./words";

// The first of February 2027 is a Monday.
const START = "2027-02-01";
const day = (n: number) => `2027-02-${String(n).padStart(2, "0")}`;
const met = (...days: number[]): CheckIn[] => days.map((n) => ({ date: day(n), amount: 1, met: true, visibility: "private", reflection: "", message: "" }));
const make = (change: Partial<Challenge> = {}): Challenge => ({
  id: "c", kind: "each", title: "Read daily", description: "", category: "faith", frequency: "daily", times: null, weekdays: null, target: 1, unit: "", startsOn: START, endsOn: day(23), lateJoin: true,
  closed: false, by: null, shared: 0, outOf: 0, people: [], mine: "private", days: [], ...change,
});

describe("what a challenge asks for", () => {
  it("counts every day, both ends included", () => {
    expect(planned(make())).toBe(23);
    expect(planned(make(), day(3))).toBe(3);
    expect(planned(make(), "2027-01-31")).toBe(0);
    expect(planned(make(), "2027-05-01")).toBe(23);
  });
  it("counts weeks from the first day, and part of a week for what fits in it", () => {
    // The same three weeks and two days as in supabase/tests/circles.sql.
    expect(planned(make({ frequency: "weekly", times: 3 }))).toBe(11);
  });
  it("counts chosen weekdays", () => {
    expect(planned(make({ frequency: "custom", weekdays: [1, 4] }), day(14))).toBe(4);
  });
  it("leaves exempt days out", () => {
    expect(planned(make(), day(10), (d) => d >= day(3) && d <= day(7))).toBe(5);
  });
  it("has no end for a goal without a date", () => {
    expect(planned(make({ kind: "together", frequency: null, endsOn: null }))).toBe(0);
  });
});

describe("what was done", () => {
  it("does not count a day that fell short", () => {
    expect(done(make({ days: [...met(1, 2), { ...met(3)[0], met: false }] }))).toBe(2);
  });
  it("counts no more in a week than it asks for", () => {
    expect(done(make({ frequency: "weekly", times: 3, days: met(1, 2, 3, 4, 5, 8, 9) }))).toBe(5);
  });
  it("adds up amounts for a shared goal", () => {
    expect(done(make({ kind: "together", days: met(1, 2).map((d) => ({ ...d, amount: 20 })) }))).toBe(40);
  });
  it("knows its milestones", () => {
    expect(milestones(make({ days: met(1, 2, 3, 4, 5, 6, 8) }))).toEqual([1, 7]);
    expect(milestones(make())).toEqual([]);
  });
  it("never says that something is complete before it is", () => {
    expect(percent(199, 200)).toBe(99);
    expect(percent(5, 0)).toBe(0);
    expect(percent(12, 10)).toBe(100);
  });
});

describe("today", () => {
  it("asks for a day once", () => {
    expect(isOpen(make(), day(2))).toBe(true);
    expect(isOpen(make({ days: met(2) }), day(2))).toBe(false);
    expect(forToday(make({ days: met(2) }), day(2))).toBe(true);
  });
  it("asks nobody who does not take part, and nothing outside the dates", () => {
    expect(forToday(make({ mine: null }), day(2))).toBe(false);
    expect(forToday(make(), "2027-01-31")).toBe(false);
    expect(forToday(make(), day(24))).toBe(false);
    expect(forToday(make({ closed: true }), day(2))).toBe(false);
    expect(forToday(make({ frequency: "custom", weekdays: [5] }), day(2))).toBe(false);
  });
  it("leaves the rest of a week alone once it is full", () => {
    const c = make({ frequency: "weekly", times: 2, days: met(1, 2) });
    expect(forToday(c, day(3))).toBe(false);
    expect(forToday(c, day(2))).toBe(true);
    expect(forToday(c, day(8))).toBe(true);
  });
  it("records at most a week back, and never ahead", () => {
    expect(canRecord(make(), day(10), day(17))).toBe(true);
    expect(canRecord(make(), day(9), day(17))).toBe(false);
    expect(canRecord(make(), day(18), day(17))).toBe(false);
  });
  it("knows what is coming, open and finished", () => {
    expect([stage(make(), "2027-01-31"), stage(make(), START), stage(make(), day(24)), stage(make({ closed: true }), START), stage(make({ endsOn: null }), "2030-01-01")]).toEqual(["coming", "open", "finished", "finished", "open"]);
  });
});

it("sums up the last seven days, without exempt ones", () => {
  const all = [make({ days: met(6, 7) }), make({ id: "w", frequency: "weekly", times: 3, days: met(5) }), make({ id: "x", mine: null, days: met(5) })];
  expect(lastWeek(all, day(8), (d) => d === day(4)).map((d) => `${d.done}/${d.total}`)).toEqual(["0/1", "0/1", "0/0", "1/2", "1/1", "1/1", "0/1"]);
});

describe("words", () => {
  it("say how often", () => {
    expect(rhythm(make({ frequency: "weekly", times: 3 }))).toBe("3 times a week");
    expect(rhythm(make({ target: 8000, unit: "steps" }))).toBe("Every day, 8,000 steps");
    expect(rhythm(make({ frequency: "custom", weekdays: [0, 4, 1] }))).toBe("Mon, Thu, Sun");
  });
  it("never name the challenge of a general check-in", () => {
    const post = { kind: "checkin", challenge: null, met: true, amount: null } as Post;
    expect(deed(post, String)).toBe("met a goal");
    expect(preview("Maryam", make({ title: "Tahajjud" }), "general", 1)).toBe("Your Circle reads: Maryam met a goal.");
    expect(preview("Maryam", make({ title: "Tahajjud" }), "private", 1)).toBe("Only you see this.");
    expect(preview("Maryam", make({ title: "Tahajjud" }), "circle", 1)).toBe("Your Circle reads: Maryam checked in to Tahajjud.");
  });
  it("say when", () => {
    const now = Date.parse("2027-02-10T12:00:00Z");
    expect([ago("2027-02-10T11:59:40Z", now), ago("2027-02-10T11:20:00Z", now), ago("2027-02-10T03:00:00Z", now), ago("2027-01-03T12:00:00Z", now)]).toEqual(["Just now", "40 min ago", "9 h ago", "3 Jan"]);
  });
});
