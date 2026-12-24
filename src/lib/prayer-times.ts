import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from "adhan";
import { addDays, fromKey, type DateKey } from "./dates";
import { PRAYERS, type Prayer } from "./progress";

/**
 * Prayer times, worked out on the device by the Adhan library from the sun's position.
 * No location is ever sent anywhere.
 */
export type Place = { name: string; country?: string; lat: number; lng: number; timeZone: string };
export type Method = keyof typeof METHODS;
export type Asr = "standard" | "hanafi";
export type PrayerSettings = {
  place: Place;
  method: Method;
  asr: Asr;
  /** Minutes to add, to follow a local mosque. */
  adjust: Partial<Record<Prayer, number>>;
};

export const METHODS = {
  MuslimWorldLeague: "Muslim World League",
  NorthAmerica: "ISNA, North America",
  MoonsightingCommittee: "Moonsighting Committee",
  Egyptian: "Egyptian General Authority",
  Karachi: "University of Karachi",
  UmmAlQura: "Umm al-Qura, Makkah",
  Dubai: "Dubai",
  Kuwait: "Kuwait",
  Qatar: "Qatar",
  Singapore: "Singapore, Malaysia, Indonesia",
  Turkey: "Diyanet, Turkey (approximate)",
  Tehran: "University of Tehran",
} as const;

export const MAX_ADJUST = 30;

const USUAL: [Method, string][] = [
  ["NorthAmerica", "US CA"], ["MoonsightingCommittee", "GB IE"], ["UmmAlQura", "SA"], ["Egyptian", "EG"], ["Karachi", "PK IN BD AF"],
  ["Dubai", "AE"], ["Kuwait", "KW"], ["Qatar", "QA"], ["Singapore", "SG MY ID BN"], ["Turkey", "TR"], ["Tehran", "IR"],
];
/** A starting point by country. Mosques differ, so the person can always change it. */
export const suggestedMethod = (country?: string): Method =>
  USUAL.find(([, countries]) => country && countries.split(" ").includes(country))?.[0] ?? "MuslimWorldLeague";

export type DayTimes = Record<Prayer, Date> & { sunrise: Date };

/** The times for one calendar date at the place, or null where the sun gives none, as near the poles. */
export function timesOn(date: DateKey, { place, method, asr, adjust }: PrayerSettings, inRamadan = false): DayTimes | null {
  const at = new Coordinates(place.lat, place.lng);
  const params = CalculationMethod[method]();
  params.madhab = asr === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(at);
  for (const p of PRAYERS) params.adjustments[p.toLowerCase() as Lowercase<Prayer>] = adjust[p] ?? 0;
  // Umm al-Qura sets Isha two hours after Maghrib in Ramadan, instead of an hour and a half.
  if (method === "UmmAlQura" && inRamadan) params.adjustments.isha += 30;
  // Adhan reads the year, month and day of this date, which fromKey sets in the same local terms.
  const t = new PrayerTimes(at, fromKey(date), params);
  const times: DayTimes = { Fajr: t.fajr, sunrise: t.sunrise, Dhuhr: t.dhuhr, Asr: t.asr, Maghrib: t.maghrib, Isha: t.isha };
  return Object.values(times).every((d) => d instanceof Date && !Number.isNaN(d.getTime())) ? times : null;
}

export type Next = { prayer: Prayer; date: DateKey; at: Date; minutes: number };

/**
 * The next prayer from any moment. It looks at the days on either side too: Isha can fall after
 * midnight in summer, and after Isha the next prayer belongs to tomorrow.
 */
export function nextPrayer(now: Date, today: DateKey, on: (date: DateKey) => DayTimes | null): Next | null {
  const coming = [-1, 0, 1, 2].flatMap((n) => {
    const date = addDays(today, n), times = on(date);
    return times ? PRAYERS.map((prayer) => ({ prayer, date, at: times[prayer] })) : [];
  }).filter((p) => p.at > now).sort((a, b) => a.at.getTime() - b.at.getTime())[0];
  // Rounded up, so it never says "now" early.
  return coming ? { ...coming, minutes: Math.ceil((coming.at.getTime() - now.getTime()) / 60_000) } : null;
}

/** How far the day has moved along the five prayers: 0 at Fajr, 4 at Isha. */
export function alongDay(now: Date, times: DayTimes): number {
  const at = PRAYERS.map((p) => times[p].getTime()), t = now.getTime();
  if (t <= at[0]) return 0;
  const i = at.findIndex((x) => x > t);
  return i < 0 ? at.length - 1 : i - 1 + (t - at[i - 1]) / (at[i] - at[i - 1]);
}

/** A clock time where the place is, whatever time zone the device is in. */
export const clock = (at: Date, timeZone: string, locale?: string) =>
  new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).format(at).replace(/\s?([ap])\.?\s?m\.?$/i, (_, x: string) => ` ${x.toLowerCase()}m`);

export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
}

/** Whether the clock on this device and at the place disagree right now, as after travelling. */
export function elsewhere(now: Date, timeZone: string): boolean {
  const wall = (zone?: string) => new Intl.DateTimeFormat("en", { dateStyle: "short", timeStyle: "short", timeZone: zone }).format(now);
  return wall(timeZone) !== wall();
}

export type City = Place & { region: string; country: string };
export type CityFile = { zones: string[]; regions: string[]; cities: string[] };

export const readCities = ({ zones, regions, cities }: CityFile): City[] =>
  cities.map((row) => {
    const [name, region, country, lat, lng, zone] = row.split("|");
    return { name, region: regions[Number(region)], country, lat: Number(lat), lng: Number(lng), timeZone: zones[Number(zone)] };
  });

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Spellings that Muslims commonly use, where the list has another. */
const ALSO: Record<string, string> = { makkah: "mecca", madinah: "medina", madina: "medina", "al quds": "jerusalem" };

/** Largest cities first, as in the list. With nothing typed, the ones in the device's time zone. */
export function findCities(cities: City[], query: string, timeZone: string, count = 6): City[] {
  const typed = plain(query);
  if (!typed) return cities.filter((c) => c.timeZone === timeZone).slice(0, count);
  const q = ALSO[typed] ?? typed;
  const matches = cities.filter((c) => `${plain(c.name)} ${plain(c.region)}`.startsWith(q));
  return (matches.length ? matches : cities.filter((c) => plain(c.name).includes(q))).slice(0, count);
}

/** The nearest listed city, for a name and a country. Null when the closest is far away. */
export function nearestCity(cities: City[], lat: number, lng: number): City | null {
  const rad = Math.PI / 180;
  let best: City | null = null, least = 100;
  for (const c of cities) {
    const x = (((c.lng - lng + 540) % 360) - 180) * Math.cos(lat * rad), y = c.lat - lat;
    const km = Math.hypot(x, y) * 111;
    if (km < least) { least = km; best = c; }
  }
  return best;
}
