import { describe, expect, it } from "vitest";
import { addDays, daysBetween, hijriDate } from "./dates";
import { dayProgress, expectedRamadan, ramadanDay, ramadanTotals, rollRamadan, type DayLog, throughMushaf } from "./progress";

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
  it("counts a prayer that was prayed on an exempt day, and never one that was not", () => {
    expect(dayProgress({ prayers: { Fajr: true }, pages: 4, exempt: true }, 4, true)).toEqual({ done: 2, total: 2, percent: 100 });
  });
  it("crosses a leap day", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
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
  it("keeps later reading out of a Ramadan that is over", () => {
    const s = { start: "2027-02-08", length: 30 } as const;
    // Pages read on a later day are not taken off what was read in Ramadan.
    expect(ramadanTotals({ "2027-02-08": { prayers: {}, pages: 104 }, "2027-03-20": { prayers: {}, pages: 104 } }, s, "2027-03-20")).toMatchObject({ pages: 104, pagesPerDay: 500 });
  });
  it("finds the calculated Ramadan for any year", () => {
    expect(expectedRamadan("2026-12-23")).toEqual({ start: "2027-02-08", length: 29 });
    expect(expectedRamadan("2027-02-20").start).toBe("2027-02-08");
    expect(expectedRamadan("2027-12-31").start).toBe("2028-01-28");
    // 2030 holds two of them.
    expect(expectedRamadan("2030-01-01").start).toBe("2030-01-05");
    expect(expectedRamadan("2030-06-01").start).toBe("2030-12-26");
  });
  it("moves on once Ramadan is well past, and remembers the last one", () => {
    const own = { ramadan: { start: "2027-02-09", length: 30 } as const, pastRamadans: [] };
    expect(rollRamadan(own, "2027-03-20")).toBe(own);
    expect(rollRamadan(own, "2027-05-01")).toEqual({ ramadan: { start: "2028-01-28", length: 29 }, pastRamadans: [own.ramadan] });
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

describe("through the mushaf", () => {
  it("starts again after 604 pages, and remembers the times", () => {
    const day = (pages: number) => ({ prayers: {}, pages });
    expect(throughMushaf({})).toEqual({ times: 0, pages: 0 });
    expect(throughMushaf({ "2026-12-01": day(600), "2026-12-02": day(10) })).toEqual({ times: 1, pages: 6 });
  });
});
