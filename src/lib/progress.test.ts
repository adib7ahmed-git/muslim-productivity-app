import { describe, expect, it } from "vitest";
import { addDays, daysBetween, hijriDate } from "./dates";
import { dayProgress, ramadanDay, ramadanTotals, type DayLog } from "./progress";

const all = { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true };

describe("dates", () => {
  it("crosses months, years and clock changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
    expect(daysBetween("2026-12-23", "2027-02-08")).toBe(47);
  });
  it("formats the Hijri date", () => {
    expect(hijriDate("2027-02-08")).toMatch(/^1 Ramadan 1448/);
  });
});

describe("dayProgress", () => {
  it("counts six items, and seven in Ramadan", () => {
    const log: DayLog = { prayers: all, pages: 4 };
    expect(dayProgress(log, 4, false)).toEqual({ done: 6, total: 6, percent: 100 });
    expect(dayProgress(log, 4, true)).toMatchObject({ done: 6, total: 7 });
  });
  it("leaves prayers and the fast out on an exempt day", () => {
    expect(dayProgress({ prayers: {}, pages: 4, exempt: true }, 4, true)).toEqual({ done: 1, total: 1, percent: 100 });
  });
});

describe("Ramadan", () => {
  it.each([29, 30] as const)("ends after day %i", (length) => {
    const s = { start: "2027-02-08", length };
    expect(ramadanDay("2027-02-07", s)).toBeNull();
    expect(ramadanDay(addDays(s.start, length - 1), s)).toBe(length);
    expect(ramadanDay(addDays(s.start, length), s)).toBeNull();
  });
  it("totals logs and spreads remaining pages", () => {
    const s = { start: "2027-02-08", length: 30 } as const;
    const logs = {
      "2027-02-08": { prayers: all, pages: 24, fast: "kept", taraweeh: true },
      "2027-02-09": { prayers: {}, pages: 0, exempt: true },
    } satisfies Record<string, DayLog>;
    expect(ramadanTotals(logs, s, "2027-02-09")).toMatchObject({ kept: 1, exempt: 1, taraweeh: 1, pages: 24, elapsed: 2, pagesPerDay: 20 });
    expect(ramadanTotals({}, s, "2026-12-23")).toMatchObject({ elapsed: 0, pagesPerDay: 21 });
  });
});
