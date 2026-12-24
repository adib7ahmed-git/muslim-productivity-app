import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { alongDay, clock, duration, findCities, nearestCity, nextPrayer, readCities, suggestedMethod, timesOn, type PrayerSettings } from "./prayer-times";
import { PRAYERS } from "./progress";

const toronto: PrayerSettings = { place: { name: "Toronto", country: "CA", lat: 43.7, lng: -79.42, timeZone: "America/Toronto" }, method: "NorthAmerica", asr: "standard", adjust: {} };
const at = (settings: PrayerSettings, change: Partial<PrayerSettings["place"]>) => ({ ...settings, place: { ...settings.place, ...change } });
const shown = (date: string) => {
  const times = timesOn(date, toronto)!;
  return PRAYERS.map((p) => clock(times[p], toronto.place.timeZone, "en-US"));
};
const on = (s: PrayerSettings) => (date: string) => timesOn(date, s);

describe("prayer times", () => {
  it("agree with praytimes.org, an independent calculation, to within two minutes", () => {
    expect(shown("2026-12-24")).toEqual(["6:23 am", "12:18 pm", "2:28 pm", "4:45 pm", "6:12 pm"]);
    expect(shown("2027-06-21")).toEqual(["3:45 am", "1:21 pm", "5:26 pm", "9:03 pm", "10:54 pm"]);
  });
  it("come in order, on the right date, every day of the year", () => {
    for (let i = 0; i < 366; i++) {
      const date = new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(0, 10), t = timesOn(date, toronto)!;
      const order = [t.Fajr, t.sunrise, t.Dhuhr, t.Asr, t.Maghrib, t.Isha].map(Number);
      expect(order, date).toEqual([...order].sort((a, b) => a - b));
      expect(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(t.Dhuhr)).toBe(date);
    }
  });
  it("follow the clocks when they change", () => {
    const noon = (date: string) => clock(timesOn(date, toronto)!.Dhuhr, "America/Toronto", "en-US");
    expect([noon("2027-03-13"), noon("2027-03-14")]).toEqual(["12:28 pm", "1:28 pm"]);
  });
  it("are written alike in every kind of English, and never end in a full stop", () => {
    const { Asr } = timesOn("2026-12-24", toronto)!;
    expect(["en-US", "en-CA", "en-AU", "en-GB"].map((l) => clock(Asr, "America/Toronto", l))).toEqual(["2:28 pm", "2:28 pm", "2:28 pm", "14:28"]);
  });
  it("change with the Asr setting, the mosque's minutes and Umm al-Qura's Ramadan", () => {
    const day = "2026-12-24", minutes = (a: Date, b: Date) => (Number(b) - Number(a)) / 60_000;
    const base = timesOn(day, toronto)!;
    expect(minutes(base.Asr, timesOn(day, { ...toronto, asr: "hanafi" })!.Asr)).toBeGreaterThan(20);
    expect(minutes(base.Maghrib, timesOn(day, { ...toronto, adjust: { Maghrib: 5 } })!.Maghrib)).toBe(5);
    const makkah = { ...at(toronto, { lat: 21.43, lng: 39.83, timeZone: "Asia/Riyadh" }), method: "UmmAlQura" as const };
    const usual = timesOn("2027-02-20", makkah)!, ramadan = timesOn("2027-02-20", makkah, true)!;
    expect([minutes(usual.Maghrib, usual.Isha), minutes(ramadan.Maghrib, ramadan.Isha)]).toEqual([90, 120]);
  });
  it("say so where the sun does not rise or set", () => {
    expect(timesOn("2026-12-24", at(toronto, { lat: 78.2, lng: 15.6, timeZone: "Arctic/Longyearbyen" }))).toBeNull();
  });
});

describe("the next prayer", () => {
  it("is tomorrow's Fajr after Isha, and today's after midnight", () => {
    expect(nextPrayer(new Date("2026-12-25T03:00:00Z"), "2026-12-24", on(toronto))).toMatchObject({ prayer: "Fajr", date: "2026-12-25" });
    expect(nextPrayer(new Date("2026-12-25T06:00:00Z"), "2026-12-25", on(toronto))).toMatchObject({ prayer: "Fajr", date: "2026-12-25" });
  });
  it("is still last night's Isha when that falls after midnight", () => {
    const glasgow = { ...at(toronto, { lat: 55.86, lng: -4.25, timeZone: "Europe/London" }), method: "MuslimWorldLeague" as const, adjust: { Isha: 30 } };
    const isha = timesOn("2027-06-20", glasgow)!.Isha;
    const late = { ...glasgow, adjust: { Isha: 30 + Math.ceil((Date.parse("2027-06-20T23:05:00Z") - Number(isha)) / 60_000) } };
    expect(nextPrayer(new Date("2027-06-20T23:01:00Z"), "2027-06-21", on(late))).toMatchObject({ prayer: "Isha", date: "2027-06-20" });
  });
  it("counts down in whole minutes and never says now early", () => {
    const { Asr } = timesOn("2026-12-24", toronto)!;
    expect(nextPrayer(new Date(Number(Asr) - 61_000), "2026-12-24", on(toronto))).toMatchObject({ prayer: "Asr", minutes: 2 });
    expect(nextPrayer(Asr, "2026-12-24", on(toronto))).toMatchObject({ prayer: "Maghrib" });
    expect([duration(0), duration(59), duration(60), duration(72)]).toEqual(["0 min", "59 min", "1 h", "1 h 12 min"]);
  });
  it("moves along the day from Fajr to Isha", () => {
    const t = timesOn("2026-12-24", toronto)!, middle = new Date((Number(t.Dhuhr) + Number(t.Asr)) / 2);
    expect([t.Fajr, middle, t.Isha, new Date(Number(t.Isha) + 1)].map((d) => alongDay(d, t))).toEqual([0, 1.5, 4, 4]);
  });
});

describe("cities", () => {
  const cities = readCities(JSON.parse(readFileSync("public/data/cities.json", "utf8")));
  const find = (q: string, zone = "America/Toronto") => findCities(cities, q, zone).map((c) => `${c.name}, ${c.country}`);
  it("suggest the person's time zone first, and find names as people write them", () => {
    expect(find("")[0]).toBe("Toronto, CA");
    expect(find("london")).toEqual(expect.arrayContaining(["London, GB", "London, CA"]));
    expect(find("london ont")).toEqual(["London, CA"]);
    expect(find("Makkah")[0]).toBe("Mecca, SA");
    expect(find("montreal")[0]).toMatch(/^Montr[eé]al, CA$/);
    expect(find("zzzz")).toEqual([]);
  });
  it("name a location by the nearest one, or not at all in the middle of the sea", () => {
    expect(nearestCity(cities, 43.65, -79.38)).toMatchObject({ country: "CA", timeZone: "America/Toronto" });
    expect(nearestCity(cities, 0, -150)).toBeNull();
  });
  it("suggest the usual method for the country", () => {
    expect([suggestedMethod("CA"), suggestedMethod("PK"), suggestedMethod("FR"), suggestedMethod()]).toEqual(["NorthAmerica", "Karachi", "MuslimWorldLeague", "MuslimWorldLeague"]);
  });
});
